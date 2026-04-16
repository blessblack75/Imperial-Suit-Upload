(() => {
  const WAIT_TIMEOUT_MS = 5000;
  const start = Date.now();

  const init = () => {
    if (typeof supabase === 'undefined') {
      if (Date.now() - start > WAIT_TIMEOUT_MS) {
        console.error('Supabase library is not loaded. Ensure https://cdn.jsdelivr.net/npm/@supabase/supabase-js is included before supabaseClient.js.');
        return;
      }
      requestAnimationFrame(init);
      return;
    }

    const url = (window.SUPABASE_URL || '').trim();
    const key = (window.SUPABASE_ANON_KEY || '').trim();

    if (!url || !key || url.includes('<') || key.includes('<')) {
      console.error('Supabase is not ready (check SUPABASE_URL / SUPABASE_ANON_KEY and reload).');
      return;
    }

    window.supabase = supabase.createClient(url, key);
    console.log('SUPABASE CONNECTED');
  };

  init();
})();
