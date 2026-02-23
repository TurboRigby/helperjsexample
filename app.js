(() => {
  const store = new _.storage(localStorage, 'kanban:');
  let windowsReady = false;

  const columns = [
    {
      id: 'todo',
      title: 'Todo',
      dot: 'bg-amber-400',
      count: 'bg-zinc-800 text-zinc-200'
    },
    {
      id: 'doing',
      title: 'In Progress',
      dot: 'bg-sky-400',
      count: 'bg-zinc-700 text-zinc-100'
    },
    {
      id: 'done',
      title: 'Completed',
      dot: 'bg-emerald-400',
      count: 'bg-zinc-600 text-zinc-100'
    }
  ];

  const startState = {
    todo: [
      { id: uid(), text: 'Собрать базовый интерфейс', createdAt: Date.now() },
      { id: uid(), text: 'Добавить drag and drop', createdAt: Date.now() }
    ],
    doing: [],
    done: []
  };

  const state = loadState();

  function uid() {
    return Math.random().toString(36).slice(2, 10);
  }

  function loadState() {
    try {
      const raw = store.get('state');
      if (!raw) return structuredClone(startState);
      const parsed = JSON.parse(raw);
      for (const col of columns) {
        if (!Array.isArray(parsed[col.id])) parsed[col.id] = [];
      }
      return parsed;
    } catch (_) {
      return structuredClone(startState);
    }
  }

  function saveState() {
    store.set('state', JSON.stringify(state));
  }

  function initWindows() {
    if (windowsReady) return;

    const manager = _.$.id('windowManager');
    const hider = _.$.id('windowHider');
    if (!manager || !hider) return;

    _.win.manager = manager;
    _.win.hider = hider;
    _.win.winAttrs = 'class="pointer-events-auto fixed overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 text-zinc-100 shadow-2xl"';
    _.win.dragAttrs = 'class="flex cursor-move select-none items-center justify-between gap-2 border-b border-zinc-700 bg-zinc-800/90 px-3 py-2"';
    _.win.titleAttrs = 'class="text-sm font-semibold text-zinc-100"';
    _.win.renameAttrs = 'class="w-full rounded-md border border-zinc-600 bg-zinc-900 px-2 py-1 text-sm text-zinc-100 focus:outline-none"';
    _.win.btnAttrs = 'class="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-600 bg-zinc-800 text-xs text-zinc-200 transition hover:bg-zinc-700"';
    _.win.hiderAttrs = 'class="inline-flex items-center rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200 transition hover:bg-zinc-700"';
    _.win.defBtns = [['X', win => _.win.close(win)]];

    windowsReady = true;
  }

  function render() {
    const app = _.$.id('app');
    app.innerHTML = '';

    const view = _.html`
      <section class="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-10">
        <header class="mb-4">
          <p class="text-xs text-zinc-500">Kanban</p>
          <h1 class="text-2xl font-semibold text-zinc-100 md:text-3xl">Todo Board</h1>
        </header>
        <form class="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 shadow-[0_20px_35px_-20px_rgba(0,0,0,.55)] backdrop-blur md:p-4" id="addForm">
          <div class="flex flex-col gap-2 sm:flex-row">
            <input
              class="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-700/60"
              id="taskText"
              type="text"
              placeholder="Новая задача"
              maxlength="140"
              required
            >
            <button
              class="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700 active:bg-zinc-600"
              type="submit"
            >
              Добавить
            </button>
          </div>
        </form>
        <div class="mt-4 grid grid-cols-1 gap-3 md:mt-5 md:grid-cols-3 md:gap-4" id="board"></div>
      </section>
    `;

    app.append(view);

    const board = _.$.id('board');

    for (const col of columns) {
      const columnEl = _.html`
        <article class="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 shadow-[0_20px_35px_-20px_rgba(0,0,0,.55)] backdrop-blur md:p-4">
          <h2 class="flex items-center justify-between text-sm font-medium text-zinc-200">
            <span class="inline-flex items-center gap-2">
              <i class="h-2 w-2 rounded-full ${col.dot}"></i>
              ${col.title}
            </span>
            <span class="rounded-lg px-2 py-0.5 text-xs ${col.count}">
              ${state[col.id].length}
            </span>
          </h2>
          <div class="dropzone mt-3 min-h-[280px] rounded-xl border border-dashed border-zinc-800 bg-zinc-950/70 p-2 transition" data-column="${col.id}"></div>
        </article>
      `;

      const zone = _.$.q('.dropzone', columnEl);
      const tasks = state[col.id];

      if (!tasks.length) {
        zone.append(_.html`<p class="m-1 text-sm text-zinc-500">Пусто</p>`);
      }

      for (const task of tasks) {
        const card = _.html`
          <div
            class="card mb-2 cursor-grab rounded-xl border border-zinc-700 bg-zinc-900 p-3 shadow-sm transition hover:border-zinc-600 active:cursor-grabbing"
            draggable="true"
            data-id="${task.id}"
            data-column="${col.id}"
          >
            <p class="text-sm leading-5 text-zinc-100">${escapeHtml(task.text)}</p>
            <footer class="mt-2 flex items-center justify-between">
              <time class="text-xs text-zinc-500">${new Date(task.createdAt).toLocaleDateString('ru-RU')}</time>
              <button
                class="rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-300 transition hover:border-zinc-600 hover:text-zinc-100"
                type="button"
                data-remove="${task.id}"
              >
                Удалить
              </button>
            </footer>
          </div>
        `;
        zone.append(card);
      }

      board.append(columnEl);
    }

    bindEvents();
  }

  function escapeHtml(value) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return String(value).replace(/[&<>"']/g, m => map[m]);
  }

  function bindEvents() {
    const form = _.$.id('addForm');
    const input = _.$.id('taskText');

    _.$.on(form, 'submit', event => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;

      state.todo.unshift({
        id: uid(),
        text,
        createdAt: Date.now()
      });

      input.value = '';
      saveState();
      render();
    });

    _.$.qa('[data-remove]').forEach(button => {
      _.$.on(button, 'click', () => {
        const id = button.dataset.remove;
        openDeleteDialog(id);
      });
    });

    _.$.qa('.card').forEach(card => {
      _.$.on(card, 'dragstart', event => {
        const payload = {
          id: card.dataset.id,
          from: card.dataset.column
        };
        event.dataTransfer.setData('application/json', JSON.stringify(payload));
      });
    });

    _.$.qa('.dropzone').forEach(zone => {
      _.$.on(zone, 'dragover', event => {
        event.preventDefault();
        zone.classList.add('ring-2', 'ring-zinc-600', 'border-zinc-600', 'bg-zinc-900');
      });

      _.$.on(zone, 'dragleave', () => {
        zone.classList.remove('ring-2', 'ring-zinc-600', 'border-zinc-600', 'bg-zinc-900');
      });

      _.$.on(zone, 'drop', event => {
        event.preventDefault();
        zone.classList.remove('ring-2', 'ring-zinc-600', 'border-zinc-600', 'bg-zinc-900');

        let payload;
        try {
          payload = JSON.parse(event.dataTransfer.getData('application/json'));
        } catch (_) {
          return;
        }

        moveTask(payload.id, payload.from, zone.dataset.column);
        saveState();
        render();
      });
    });
  }

  function findTask(taskId) {
    for (const col of columns) {
      const list = state[col.id];
      const index = list.findIndex(task => task.id === taskId);
      if (index >= 0) {
        return { colId: col.id, index, task: list[index] };
      }
    }
    return null;
  }

  function openDeleteDialog(taskId) {
    const found = findTask(taskId);
    if (!found) return;

    initWindows();
    if (!_.win.manager || !_.win.hider) {
      removeTask(taskId);
      saveState();
      render();
      return;
    }

    const preview = escapeHtml(found.task.text).slice(0, 120);
    const win = _.win.open(
      'delete',
      `
        <div class="box-border flex h-full flex-col p-4">
          <div>
            <p class="text-sm font-medium text-zinc-100">Точно удалить задачу?</p>
            <p class="mt-2 rounded-lg border border-zinc-700 bg-zinc-950/70 px-3 py-2 text-sm text-zinc-300">${preview}</p>
          </div>
          <div class="mt-auto flex justify-end gap-2 pt-4">
            <button id="cancelDelete{winId}" class="rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-1.5 text-sm text-zinc-200 transition hover:bg-zinc-700">Отмена</button>
            <button id="confirmDelete{winId}" class="rounded-lg border border-red-400/50 bg-red-500/20 px-3 py-1.5 text-sm text-red-100 transition hover:bg-red-500/30">Удалить</button>
          </div>
        </div>
      `,
      'style="top:18%;left:50%;transform:translateX(-50%);width:420px;max-width:92vw;height:252px;"'
    );
    win.setTitle('Подтверждение удаления');
    // _.win reserves header separately, so content must subtract header height.
    const headerHeight = Math.ceil(win.drag.getBoundingClientRect().height || 0);
    win.content.style.height = `calc(100% - ${headerHeight}px)`;

    const cancelBtn = _.$.id(`cancelDelete${win.id}`);
    const confirmBtn = _.$.id(`confirmDelete${win.id}`);

    if (cancelBtn) {
      _.$.on(cancelBtn, 'click', () => win.close());
    }
    if (confirmBtn) {
      _.$.on(confirmBtn, 'click', () => {
        removeTask(taskId);
        saveState();
        render();
        win.close();
      });
    }
  }

  function removeTask(taskId) {
    for (const col of columns) {
      const list = state[col.id];
      const index = list.findIndex(task => task.id === taskId);
      if (index >= 0) {
        list.splice(index, 1);
        return;
      }
    }
  }

  function moveTask(taskId, from, to) {
    if (!from || !to || from === to) return;
    const source = state[from];
    const target = state[to];
    if (!source || !target) return;

    const index = source.findIndex(task => task.id === taskId);
    if (index < 0) return;

    const [task] = source.splice(index, 1);
    target.unshift(task);
  }

  initWindows();
  render();
})();
