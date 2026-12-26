import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserLock, Controller, type WithLock } from '../src/controller';
import { Halt } from '../src/model';
import { Store } from '../src/storage';
import { choice, data, fakeAdapter, fill, settings, writing } from './fixtures';

const lock: WithLock = async (_key, job) => job();
beforeEach(() => { localStorage.clear(); document.body.innerHTML = ''; });
afterEach(() => { vi.unstubAllGlobals(); });

describe('practice execution and recovery', () => {
  it('fills all questions, submits the block once, and re-reads before marking done', async () => {
    const f = fakeAdapter(data(choice, fill, writing)), store = new Store();
    const c = new Controller(f.adapter, store, lock);
    await c.start(f.unit, settings);
    expect(c.progress.status).toBe('done'); expect(c.progress.completed).toBe(3);
    expect(f.adapter.submit).toHaveBeenCalledTimes(1); expect(f.adapter.load).toHaveBeenCalledTimes(3);
    expect(store.read(f.unit.key)?.phase).toBe('verified');
    const raw = localStorage.getItem('thoa:v1:' + f.unit.key)!;
    expect(raw).not.toContain('Hello'); expect(raw).not.toContain('Blue'); expect(raw).not.toContain('Nice to meet');
  });
  it('follows adapter next pages until the adapter reports the reachable end', async () => {
    const f = fakeAdapter(data(choice));
    const second = { ...f.unit, key: f.unit.key + ':next', contentId: '31', title: '下一题' };
    let nextCalls = 0;
    f.adapter.next = vi.fn(async () => nextCalls++ === 0 ? second : undefined);
    const c = new Controller(f.adapter, new Store(), lock);
    await c.start(f.unit, settings);
    expect(f.adapter.next).toHaveBeenCalledTimes(2);
    expect(c.progress.unitsDone).toBe(2);
  });
  it('stops instead of looping when next returns an already completed page', async () => {
    const f = fakeAdapter(data(choice));
    const second = { ...f.unit, key: f.unit.key + ':next', contentId: '31', title: '下一题' };
    let calls = 0;
    f.adapter.next = vi.fn(async () => calls++ === 0 ? second : f.unit);
    const c = new Controller(f.adapter, new Store(), lock);
    await c.start(f.unit, settings);
    expect(c.logs.at(-1)?.code).toBe('PAGE_CYCLE');
    expect(f.adapter.submit).toHaveBeenCalledTimes(1);
  });
  it('stops after the selected unit when continuous answering is disabled', async () => {
    const f = fakeAdapter(data(choice));
    const second = { ...f.unit, key: f.unit.key + ':next', contentId: '31', title: '下一题' };
    f.adapter.next = vi.fn(async () => second);
    const c = new Controller(f.adapter, new Store(), lock);
    await c.start(f.unit, { ...settings, continuous: false });
    expect(c.progress.status).toBe('done'); expect(c.progress.unitsDone).toBe(1);
    expect(f.adapter.next).not.toHaveBeenCalled();
  });
  it('requests an automatic page reload and bounded resume when answer controls are missing', async () => {
    const f = fakeAdapter(data(choice)), store = new Store(), reload = vi.fn();
    f.adapter.load = vi.fn(async () => { throw new Halt('NEEDS_RELOAD', '练习作答控件未渲染'); });
    const c = new Controller(f.adapter, store, lock, reload);
    for (let attempt = 0; attempt < 3; attempt++) await c.start(f.unit, settings);
    expect(reload).toHaveBeenCalledTimes(3);
    expect(store.takeResume()).toBe(true);
    await c.start(f.unit, settings);
    expect(reload).toHaveBeenCalledTimes(3);
    expect(c.logs.some(log => log.code === 'RELOAD_LIMIT')).toBe(true);
  });
  it('requests an automatic reload and re-detect when the page changes mid-run', async () => {
    const f = fakeAdapter(data(choice)), store = new Store(), reload = vi.fn();
    f.adapter.load = vi.fn(async () => { throw new Halt('PAGE_CHANGED', '页面或课程发生变化'); });
    const c = new Controller(f.adapter, store, lock, reload);
    await c.start(f.unit, settings);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(c.logs.some(log => log.code === 'PAGE_CHANGED_RELOAD')).toBe(true);
    expect(store.takeResume()).toBe(true);
  });
  it('asks the model instead of pausing when a question has no parseable answer', async () => {
    const f = fakeAdapter(data({ ...fill, answer: '' }));
    vi.mocked(f.adapter.fill).mockImplementation(async (_u, task) => {
      const value = (task.value as any[]).map(v => ({ idx: v.idx, answer: 'generated' }));
      f.values.set(String(task.question.id), value);
      return value;
    });
    const c = new Controller(f.adapter, new Store(), lock);
    await c.start(f.unit, { ...settings, aiAnswers: false, aiApiKey: 'ai-key' });
    expect(c.progress.status).toBe('done');
    expect(c.logs.some(log => log.code === 'AI_FALLBACK')).toBe(true);
    expect(f.adapter.fill).toHaveBeenCalledTimes(1);
  });
  it('preflights every question before changing any answer', async () => {
    const f = fakeAdapter(data(choice, { ...writing, answer: '' })), c = new Controller(f.adapter, new Store(), lock);
    await c.start(f.unit, settings);
    expect(c.progress.status).toBe('paused'); expect(c.progress.pending.length).toBeGreaterThan(0);
    expect(f.adapter.fill).not.toHaveBeenCalled(); expect(f.adapter.submit).not.toHaveBeenCalled();
  });
  it('locks repeated starts so a double click never submits twice', async () => {
    const f = fakeAdapter(data(choice)), c = new Controller(f.adapter, new Store(), lock);
    await Promise.all([c.start(f.unit, settings), c.start(f.unit, settings)]);
    expect(f.adapter.submit).toHaveBeenCalledTimes(1);
  });
  it('reconciles a persisted checkpoint against the server after refresh', async () => {
    const f = fakeAdapter(data(choice)), store = new Store();
    await new Controller(f.adapter, store, lock).start(f.unit, settings);
    const refreshed = new Controller(f.adapter, store, lock);
    await refreshed.start(f.unit, settings);
    expect(refreshed.progress.status).toBe('done'); expect(f.adapter.submit).toHaveBeenCalledTimes(1);
    expect(f.adapter.fill).toHaveBeenCalledTimes(1);
  });
  it('re-answers a verified exercise after the site resets its server answers', async () => {
    const f = fakeAdapter(data(choice)), store = new Store();
    await new Controller(f.adapter, store, lock).start(f.unit, settings);
    expect(store.read(f.unit.key)?.phase).toBe('verified');
    f.server = { ...data(choice), answerCount: 1, questionAnswerItemVOList: [{ questionId: 101, userAnswer: '' }] };
    const c = new Controller(f.adapter, store, lock);
    await c.start(f.unit, settings);
    expect(c.progress.status).toBe('done');
    expect(f.adapter.submit).toHaveBeenCalledTimes(2);
  });
  it('persists pending intent before a submission failure and blocks automatic retry', async () => {
    const f = fakeAdapter(data(choice)), store = new Store();
    vi.mocked(f.adapter.submit).mockImplementation(async () => {
      expect(store.read(f.unit.key)?.phase).toBe('pending'); throw new Halt('NETWORK', '提交网络失败');
    });
    const c = new Controller(f.adapter, store, lock); await c.start(f.unit, settings); await c.start(f.unit, settings);
    expect(f.adapter.submit).toHaveBeenCalledTimes(1); expect(c.logs.at(-1)?.code).toBe('PENDING_SUBMIT');
  });
  it('reconciles a late successful response without submitting again', async () => {
    const f = fakeAdapter(data(choice)), store = new Store();
    vi.mocked(f.adapter.submit).mockImplementation(async () => {});
    const c = new Controller(f.adapter, store, lock); await c.start(f.unit, { ...settings, timeoutMs: 10 });
    expect(c.logs.at(-1)?.code).toBe('UNCONFIRMED');
    f.server = { ...f.server, answerCount: 1, questionAnswerItemVOList: [{ questionId: 101, userAnswer: 'b' }] };
    await c.start(f.unit, settings);
    expect(c.progress.status).toBe('done'); expect(f.adapter.submit).toHaveBeenCalledTimes(1);
  });
  it('keeps a mismatched saved answer pending instead of declaring success', async () => {
    const f = fakeAdapter(data(choice)), store = new Store();
    vi.mocked(f.adapter.submit).mockImplementation(async () => {
      f.server = { ...f.server, answerCount: 1, questionAnswerItemVOList: [{ questionId: 101, userAnswer: 'a' }] };
    });
    const c = new Controller(f.adapter, store, lock); await c.start(f.unit, { ...settings, timeoutMs: 10 });
    expect(c.progress.status).toBe('paused'); expect(store.read(f.unit.key)?.phase).toBe('pending');
  });
  it('does not resubmit complete existing server records even when no keys are available', async () => {
    const f = fakeAdapter({ ...data({ ...choice, answer: '' }), answerCount: 2,
      questionAnswerItemVOList: [{ questionId: 101, userAnswer: 'b' }] });
    const c = new Controller(f.adapter, new Store(), lock); await c.start(f.unit, settings);
    expect(c.progress.status).toBe('done'); expect(f.adapter.submit).not.toHaveBeenCalled();
  });
  it('pauses after filling if the question or server attempt count changes', async () => {
    const f = fakeAdapter(data(choice));
    vi.mocked(f.adapter.fill).mockImplementation(async () => {
      f.server.questionVOList[0].stem = 'A different question'; return 'b';
    });
    const c = new Controller(f.adapter, new Store(), lock); await c.start(f.unit, settings);
    expect(c.logs.at(-1)?.code).toBe('DATA_CHANGED'); expect(f.adapter.submit).not.toHaveBeenCalled();
  });
  it('stops during an in-flight mutation and requires reconciliation before retry', async () => {
    const f = fakeAdapter(data(choice)), store = new Store();
    let release!: () => void;
    vi.mocked(f.adapter.submit).mockImplementation(() => new Promise<void>(r => { release = r; }));
    const c = new Controller(f.adapter, store, lock), running = c.start(f.unit, settings);
    await vi.waitFor(() => expect(f.adapter.submit).toHaveBeenCalledOnce());
    c.pause(true); release(); await running;
    expect(c.progress.status).toBe('stopped'); expect(store.read(f.unit.key)?.phase).toBe('pending');
    await c.start(f.unit, settings); expect(f.adapter.submit).toHaveBeenCalledOnce();
  });
  it('survives a panel listener that throws while rendering', async () => {
    const f = fakeAdapter(data(choice));
    const c = new Controller(f.adapter, new Store(), lock);
    c.subscribe(() => { throw new Error('panel disposed'); });
    await c.start(f.unit, settings);
    expect(c.progress.status).toBe('done');
  });
  it('pauses between questions without advancing to submit', async () => {
    const f = fakeAdapter(data(choice, fill)), c = new Controller(f.adapter, new Store(), lock);
    vi.mocked(f.adapter.fill).mockImplementation(async () => { c.pause(); return 'b'; });
    await c.start(f.unit, settings);
    expect(c.progress.status).toBe('paused'); expect(f.adapter.fill).toHaveBeenCalledOnce(); expect(f.adapter.submit).not.toHaveBeenCalled();
  });
  it('never clicks submit when local progress cannot be persisted', async () => {
    const f = fakeAdapter(data(choice));
    const storage = { getItem: () => null, setItem: () => { throw Error('quota'); } } as unknown as Storage;
    const c = new Controller(f.adapter, new Store(storage), lock); await c.start(f.unit, settings);
    expect(c.logs.at(-1)?.code).toBe('STORAGE_WRITE'); expect(f.adapter.submit).not.toHaveBeenCalled();
  });
  it('does not trust a previously verified checkpoint when the server record disappears', async () => {
    const f = fakeAdapter(data(choice)), store = new Store(); const c = new Controller(f.adapter, store, lock);
    await c.start(f.unit, settings); f.server = data(choice); await c.start(f.unit, settings);
    expect(c.logs.at(-1)?.code).toBe('RECORD_CHANGED'); expect(f.adapter.submit).toHaveBeenCalledOnce();
  });
  it('restricts batch execution to the frozen list from the selected chapter', async () => {
    const f = fakeAdapter(data(choice)), second = { ...f.unit, key: '/course_center/reader/student_course/12:99:31', catalogId: '99', contentId: '31' };
    vi.mocked(f.adapter.discover).mockReturnValue([f.unit, second]);
    const c = new Controller(f.adapter, new Store(), lock); await c.start(f.unit, { ...settings, allLoaded: true });
    expect(c.progress.unitsTotal).toBe(1); expect(f.adapter.submit).toHaveBeenCalledOnce();
  });
  it('reopens a completed exercise only through the explicit re-answer flow and verifies the new attempt', async () => {
    const f = fakeAdapter(data(choice)), store = new Store(), c = new Controller(f.adapter, store, lock);
    await c.start(f.unit, settings);
    expect(f.adapter.submit).toHaveBeenCalledTimes(1);
    expect(store.read(f.unit.key)?.phase).toBe('verified');
    const reopen = vi.fn(); f.adapter.reopen = reopen;
    f.adapter.next = vi.fn(async () => undefined);
    await c.reanswerAll({ ...settings, allLoaded: false, continuous: true });
    expect(reopen).toHaveBeenCalledTimes(1);
    expect(f.adapter.submit).toHaveBeenCalledTimes(2);
    expect(f.adapter.next).not.toHaveBeenCalled();
    expect(c.progress.status).toBe('done');
    expect(store.read(f.unit.key)?.phase).toBe('verified');
    expect(f.server.answerCount).toBe(2);
  });
  it('reopens and re-answers every discovered unit on the current page with the forced page-only settings', async () => {
    const f = fakeAdapter(data(choice));
    const second = { ...f.unit, key: '/course_center/reader/student_course/12:99:31', catalogId: '99', contentId: '31', title: '第二块' };
    vi.mocked(f.adapter.discover).mockReturnValue([f.unit, second]);
    const reopen = vi.fn(); f.adapter.reopen = reopen;
    f.adapter.next = vi.fn(async () => undefined);
    const c = new Controller(f.adapter, new Store(), lock);
    await c.reanswerAll({ ...settings, allLoaded: false, continuous: true });
    expect(reopen).toHaveBeenCalledTimes(2);
    expect(f.adapter.submit).toHaveBeenCalledTimes(2);
    expect(f.adapter.next).not.toHaveBeenCalled();
    expect(c.progress.status).toBe('done');
    expect(c.progress.unitsTotal).toBe(2); expect(c.progress.unitsDone).toBe(2);
  });
  it('reports NO_UNIT instead of submitting when there is nothing to re-answer', async () => {
    const f = fakeAdapter(data(choice));
    vi.mocked(f.adapter.discover).mockReturnValue([]);
    const c = new Controller(f.adapter, new Store(), lock);
    await c.reanswerAll(settings);
    expect(c.logs.at(-1)?.code).toBe('NO_UNIT');
    expect(f.adapter.submit).not.toHaveBeenCalled();
  });
});

describe('browser multi-tab lock', () => {
  it('refuses a second tab when the course lock is occupied', async () => {
    vi.stubGlobal('navigator', { locks: { request: async (_name: unknown, _options: unknown, callback: (lock: unknown) => Promise<void>) => callback(null) } });
    const job = vi.fn(); await expect(browserLock('course', job)).rejects.toThrow(/另一个标签页/); expect(job).not.toHaveBeenCalled();
  });
  it('fails visibly if the browser has no Web Locks support', async () => {
    vi.stubGlobal('navigator', {});
    await expect(browserLock('course', async () => {})).rejects.toThrow(/互斥锁/);
  });
});
