/* Keep provider acknowledgement separate from rendering and actual inbox delivery. */
(function(root, factory) {
  if(typeof module === 'object' && module.exports) module.exports = factory();
  else root.RuneFlowContactDelivery = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  async function submitInquiry(payload, options = {}) {
    const {fetchImpl = fetch, onSlow = () => {}, setTimer = setTimeout, clearTimer = clearTimeout} = options;
    const controller = new AbortController();
    const slowTimer = setTimer(onSlow, 10000);
    // Stopping the browser request cannot recall an email already accepted upstream.
    const timeout = setTimer(() => controller.abort(), 90000);
    try {
      const response = await fetchImpl('https://formsubmit.co/ajax/founder@runeflow.ai', {
        method:'POST', headers:{'Content-Type':'application/json', 'Accept':'application/json'},
        body:JSON.stringify(payload), signal:controller.signal
      });
      if(response.status === 429) return {state:'rejected', reason:'rate-limit'};
      if(response.status >= 400 && response.status < 500) return {state:'rejected', reason:'request-rejected'};
      if(!response.ok) return {state:'unconfirmed', reason:'service-error'};
      let result;
      try { result = await response.json(); }
      catch(error) { return {state:'unconfirmed', reason:'unreadable-response'}; }
      const success = typeof result?.success === 'string' ? result.success.trim().toLowerCase() : result?.success;
      if(success === true || success === 'true') return {state:'confirmed', reason:'accepted'};
      if(success === false || success === 'false') return {state:'rejected', reason:'provider-rejected'};
      return {state:'unconfirmed', reason:'unknown-response'};
    } catch(error) {
      return {state:'unconfirmed', reason:controller.signal.aborted ? 'timeout' : 'network'};
    } finally {
      clearTimer(slowTimer);
      clearTimer(timeout);
    }
  }
  return {submitInquiry};
});
