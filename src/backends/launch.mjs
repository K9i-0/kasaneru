// Launch the browser used for drawing.
// The default is the installed Google Chrome. The environment variable KASANERU_BROWSER can give the path to an executable or
// a Playwright channel name (chrome / chrome-beta / msedge / chromium and so on).
import {existsSync} from 'node:fs';
import {AsyncLocalStorage} from 'node:async_hooks';
import {channel} from 'node:diagnostics_channel';
import {chromium} from 'playwright-core';

// On macOS a detached Chrome helper can inherit stderr. Playwright waits
// for 'close' (all pipes closed), even after the browser itself has exited.
// Observe only this invocation's Chromium child. Leave its control pipes,
// the helper, and any other concurrent child processes alone.
const launches = new AsyncLocalStorage();
export async function withBrowserPipes(launch) {
  const events = channel('child_process');
  function observe({process: child}) {
    if (launches.getStore() !== observe) return;
    child.once('spawn', () => {
      if (!child.spawnargs.includes('--remote-debugging-pipe')) return;
      child.once('exit', () => {
        // Let Node flush pending diagnostic output before releasing inherited pipes.
        const timer = setTimeout(() => {
          child.stdout?.destroy();
          child.stderr?.destroy();
        }, 250).unref();
        child.once('close', () => clearTimeout(timer));
      });
    });
  }
  events.subscribe(observe);
  try {
    return await launches.run(observe, launch);
  } finally {
    events.unsubscribe(observe);
  }
}

export async function launchBrowser() {
  const choice = process.env.KASANERU_BROWSER ?? 'chrome';
  const options = existsSync(choice) ? {executablePath: choice} : choice === 'chromium' ? {} : {channel: choice};
  try {
    const launch = () => chromium.launch({...options, headless: true});
    return await (process.platform === 'darwin' ? withBrowserPipes(launch) : launch());
  } catch (e) {
    throw new Error(`Cannot launch the browser (${choice}). Install Google Chrome, or set KASANERU_BROWSER to the path of an executable.\n${e.message.split('\n')[0]}`);
  }
}
