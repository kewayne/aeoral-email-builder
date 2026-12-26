(function (global) {
  'use strict';

  var scriptEl = document.currentScript;
  var baseOrigin = (function () {
    if (scriptEl && scriptEl.src) {
      try {
        return new URL(scriptEl.src).origin;
      } catch (e) {}
    }
    return window.location.origin;
  })();

  function AeoralEditorInstance() {
    this._iframe = null;
    this._ready = false;
    this._queue = [];
    this._listeners = {};
    this._callbacks = {};
    this._pending = {};
    this._reqId = 0;
    this._boundOnMessage = this._onMessage.bind(this);
  }

  AeoralEditorInstance.prototype.init = function (options) {
    options = options || {};
    var container =
      typeof options.id === 'string'
        ? document.getElementById(options.id)
        : options.container;
    if (!container) {
      throw new Error('[aeoral-editor] Container element not found: ' + options.id);
    }

    window.removeEventListener('message', this._boundOnMessage);
    window.addEventListener('message', this._boundOnMessage);

    var params = new URLSearchParams();
    if (options.projectId) params.set('projectId', String(options.projectId));
    if (options.displayMode) params.set('displayMode', String(options.displayMode));

    var iframe = document.createElement('iframe');
    iframe.src = baseOrigin + '/embed?' + params.toString();
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.minHeight = options.minHeight || '680px';
    iframe.style.border = '0';
    iframe.style.display = 'block';
    iframe.setAttribute('allow', 'clipboard-read; clipboard-write');

    container.innerHTML = '';
    container.appendChild(iframe);
    this._iframe = iframe;
    this._initOptions = {
      projectId: options.projectId || null,
      displayMode: options.displayMode || 'email',
      mergeTags: options.mergeTags || null,
      customTools: options.customTools || null,
      appearance: options.appearance || null,
    };
  };

  AeoralEditorInstance.prototype._post = function (type, payload) {
    var msg = { source: 'aeoral-host', type: type, payload: payload };
    if (!this._ready || !this._iframe || !this._iframe.contentWindow) {
      this._queue.push(msg);
      return;
    }
    this._iframe.contentWindow.postMessage(msg, baseOrigin);
  };

  AeoralEditorInstance.prototype._flushQueue = function () {
    while (this._queue.length > 0) {
      var msg = this._queue.shift();
      this._iframe.contentWindow.postMessage(msg, baseOrigin);
    }
  };

  AeoralEditorInstance.prototype._onMessage = function (event) {
    if (event.origin !== baseOrigin) return;
    var data = event.data;
    if (!data || data.source !== 'aeoral-editor') return;

    if (data.type === 'EDITOR_READY') {
      this._ready = true;
      this._post('INIT', this._initOptions || {});
      this._flushQueue();
      this._emit('editor:ready', {});
      return;
    }

    if (data.type === 'DESIGN_UPDATED') {
      this._emit('design:updated', data.payload || {});
      return;
    }

    if (data.type === 'RESPONSE' && data.requestId && this._pending[data.requestId]) {
      var cb = this._pending[data.requestId];
      delete this._pending[data.requestId];
      cb(data.payload);
    }
  };

  AeoralEditorInstance.prototype._request = function (type, payload, cb) {
    var id = 'req_' + ++this._reqId;
    if (typeof cb === 'function') {
      this._pending[id] = cb;
    }
    var msg = { source: 'aeoral-host', type: type, requestId: id, payload: payload };
    if (!this._ready || !this._iframe || !this._iframe.contentWindow) {
      this._queue.push(msg);
      return;
    }
    this._iframe.contentWindow.postMessage(msg, baseOrigin);
  };

  AeoralEditorInstance.prototype.loadDesign = function (design) {
    this._post('LOAD_DESIGN', { design: design });
  };

  AeoralEditorInstance.prototype.saveDesign = function (cb) {
    this._request('SAVE_DESIGN', {}, cb);
  };

  AeoralEditorInstance.prototype.exportHtml = function (cb, options) {
    this._request('EXPORT_HTML', options || {}, cb);
  };

  AeoralEditorInstance.prototype.setMergeTags = function (mergeTags) {
    this._post('SET_MERGE_TAGS', { mergeTags: mergeTags });
  };

  AeoralEditorInstance.prototype.registerTool = function (tool) {
    this._post('REGISTER_TOOL', { tool: tool });
  };

  AeoralEditorInstance.prototype.addEventListener = function (event, cb) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(cb);
  };

  AeoralEditorInstance.prototype.removeEventListener = function (event, cb) {
    if (!this._listeners[event]) return;
    this._listeners[event] = this._listeners[event].filter(function (fn) {
      return fn !== cb;
    });
  };

  AeoralEditorInstance.prototype._emit = function (event, payload) {
    var list = this._listeners[event] || [];
    for (var i = 0; i < list.length; i++) {
      try {
        list[i](payload);
      } catch (e) {}
    }
  };

  AeoralEditorInstance.prototype.destroy = function () {
    window.removeEventListener('message', this._boundOnMessage);
    if (this._iframe && this._iframe.parentNode) {
      this._iframe.parentNode.removeChild(this._iframe);
    }
    this._iframe = null;
    this._ready = false;
    this._queue = [];
  };

  var defaultInstance = new AeoralEditorInstance();
  defaultInstance.createEditor = function (options) {
    var inst = new AeoralEditorInstance();
    inst.init(options);
    return inst;
  };

  global.unlayer = global.unlayer || defaultInstance;
  global.aeoralEditor = defaultInstance;
})(window);
