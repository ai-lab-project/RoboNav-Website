// Promise wrapper for the Python worker. Results come only from Python.
let worker;
let requestId = 0;
const pending = new Map();
export function callPython(payload) {
  if (!worker) {
    const path = new URL(import.meta.env.BASE_URL + 'engine-worker.js', document.baseURI);
    worker = new Worker(path);
    worker.onmessage = ({data}) => {
      const task = pending.get(data.id);
      if (!task) return;
      pending.delete(data.id);
      if (data.error) task.reject(new Error(data.error));
      else task.resolve(data.result);
    };
    worker.onerror = (event) => {
      for (const task of pending.values()) task.reject(new Error(event.message || 'Python worker failed to start.'));
      pending.clear();
      worker.terminate();
      worker = undefined;
    };
  }
  const id = ++requestId;
  return new Promise((resolve,reject) => {
    pending.set(id,{resolve,reject});
    worker.postMessage({id,payload});
  });
}
