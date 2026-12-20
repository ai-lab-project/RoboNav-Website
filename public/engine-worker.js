// Python runs in a separate worker so the UI remains smooth during calculations.
let runtimePromise;
const appRoot = new URL('./', self.location.href);
async function initialize() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      importScripts(new URL('pyodide/pyodide.js', appRoot).href);
      const py = await loadPyodide({ indexURL: new URL('pyodide/', appRoot).href });
      const response = await fetch(new URL('python/robonav.py', appRoot));
      if (!response.ok) throw new Error('Python engine could not be loaded.');
      await py.runPythonAsync(await response.text());
      await py.runPythonAsync('import json');
      return py;
    })().catch(error => { runtimePromise = undefined; throw error; });
  }
  return runtimePromise;
}
self.onmessage = async ({data}) => {
  const {id, payload} = data;
  try {
    const py = await initialize();
    if (payload.action === 'init') {
      self.postMessage({id, result: {ready:true}});
      return;
    }
    // JSON boundary prevents executing input as Python code.
    py.globals.set('_rn_payload', JSON.stringify(payload));
    const response = py.runPython('json.dumps(dispatch(json.loads(_rn_payload)))');
    self.postMessage({id, result:JSON.parse(response)});
  } catch(error) {
    self.postMessage({id,error:String(error.message || error)});
  }
};
