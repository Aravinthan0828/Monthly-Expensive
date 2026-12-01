/* RupeeFlow login gate.
 * Shown (over a blurred app) every time the app is opened.
 * The username is fixed; the password is verified against the "Credentials"
 * sheet of the linked Google Sheet / Excel via the Apps Script web app. */

const LOGIN_USERNAME = 'Aravinthan S';
const LOGIN_CACHE_KEY = 'rupeeflow_login_cache_v1';
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCK_SECONDS = 30;

let loginFailedAttempts = 0;
let loginLockedUntil = 0;
let loginBusy = false;

function loginLockedElements() {
  return $('.rf-main-shell, #rf-sidebar-desktop, #rf-mobile-offcanvas');
}

function setLoginError(msg) {
  const $err = $('#rf-login-error');
  if (msg) $err.text(msg).removeClass('d-none');
  else $err.addClass('d-none').text('');
}

function setLoginBusy(busy) {
  loginBusy = busy;
  $('#rf-login-submit').prop('disabled', busy);
  $('#rf-login-pass').prop('disabled', busy);
  $('#rf-login-spinner').toggleClass('d-none', !busy);
  $('#rf-login-submit-label').text(busy ? 'Checking sheet…' : 'Unlock');
}

async function loginHash(username, password) {
  if (!(window.crypto && window.crypto.subtle)) return null;
  const data = new TextEncoder().encode(`${username}:${password}`);
  const buf = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function showLoginGate() {
  $('body').addClass('rf-locked');
  $('#rf-login-overlay').removeClass('d-none');
  loginLockedElements().attr({ inert: '', 'aria-hidden': 'true' });
  setTimeout(() => $('#rf-login-pass').trigger('focus'), 50);
}

function unlockApp() {
  $('#rf-login-overlay').addClass('d-none');
  $('body').removeClass('rf-locked');
  loginLockedElements().removeAttr('inert').removeAttr('aria-hidden');
  $('#rf-login-pass').val('');
  setLoginError('');
}

function initLoginGate() {
  showLoginGate();

  $('#rf-login-eye').on('click', function () {
    const $pass = $('#rf-login-pass');
    const show = $pass.attr('type') === 'password';
    $pass.attr('type', show ? 'text' : 'password');
    $(this).find('i').attr('class', show ? 'bi bi-eye-slash' : 'bi bi-eye');
    $(this).attr('aria-label', show ? 'Hide password' : 'Show password');
  });

  $('#rf-login-form').on('submit', async function (e) {
    e.preventDefault();
    if (loginBusy) return;

    const now = Date.now();
    if (now < loginLockedUntil) {
      setLoginError(`Too many attempts. Try again in ${Math.ceil((loginLockedUntil - now) / 1000)}s.`);
      return;
    }

    const password = String($('#rf-login-pass').val() || '');
    if (!password) {
      setLoginError('Enter your password.');
      return;
    }

    const scriptUrl = (sheetsConfig && sheetsConfig.scriptUrl) || '';
    if (!scriptUrl) {
      setLoginError('Google Sheet URL is not set. Open js/config.js and paste your Apps Script Web App URL in RUPEEFLOW_SCRIPT_URL.');
      return;
    }

    setLoginError('');
    setLoginBusy(true);
    let authenticated = false;
    let reachable = true;
    let backendError = '';

    try {
      const res = await loginWithSheet(scriptUrl, LOGIN_USERNAME, password);
      if (res && res.ok) {
        authenticated = !!res.authenticated;
      } else {
        backendError = (res && res.error) || '';
      }
    } catch {
      reachable = false;
    }

    // Offline / sheet unreachable: fall back to the hash saved after a previous successful login.
    if (!reachable) {
      try {
        const cached = localStorage.getItem(LOGIN_CACHE_KEY);
        const h = await loginHash(LOGIN_USERNAME, password);
        if (cached && h && cached === h) authenticated = true;
        else if (!cached) backendError = 'Cannot reach the Google Sheet. Check your internet connection.';
      } catch {
        // ignore
      }
    }

    setLoginBusy(false);

    if (authenticated) {
      loginFailedAttempts = 0;
      try {
        const h = await loginHash(LOGIN_USERNAME, password);
        if (h) localStorage.setItem(LOGIN_CACHE_KEY, h);
      } catch {
        // ignore
      }
      unlockApp();
      if (typeof syncNow === 'function') syncNow({ initial: true });
      return;
    }

    if (backendError) {
      const outdated = /unsupported action/i.test(backendError);
      setLoginError(
        outdated
          ? 'Your Apps Script is outdated. Paste the latest Code.gs and deploy a new version, then try again.'
          : backendError
      );
      return;
    }

    loginFailedAttempts += 1;
    if (loginFailedAttempts >= LOGIN_MAX_ATTEMPTS) {
      loginFailedAttempts = 0;
      loginLockedUntil = Date.now() + LOGIN_LOCK_SECONDS * 1000;
      setLoginError(`Too many wrong attempts. Locked for ${LOGIN_LOCK_SECONDS} seconds.`);
    } else {
      setLoginError(reachable ? 'Incorrect password.' : 'Incorrect password (offline check).');
    }
    $('#rf-login-pass').val('').trigger('focus');
  });
}
