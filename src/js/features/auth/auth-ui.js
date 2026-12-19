import { $, setBusy, showMsg } from '../../core/dom.js';
import { isConfigured } from '../../core/config.js';
import { logo } from '../../ui/logo.js';
import { isEmail, passwordIssue, cleanName, isCode } from './validators.js';
import * as api from './api.js';
import * as session from './session.js';

const field = (name, label, type = 'text', extra = '') =>
  `<label class="field"><span>${label}</span><input class="input" name="${name}" type="${type}" ${extra}></label>`;
const pwField = (name, label, auto) =>
  `<div class="pw">${field(name, label, 'password', `autocomplete="${auto}" maxlength="72"`)}` +
  `<button type="button" class="link" data-toggle>Show</button></div>`;
const head = (title, sub) => `<div class="auth-head">${logo(56)}<h1>${title}</h1><p class="muted">${sub}</p></div>`;
const msg = '<p class="msg" role="alert" hidden></p>';
const notice = () => isConfigured() ? '' :
  '<div class="notice">Sign-in is not set up in this build yet. Add your Supabase URL and key in src/js/core/config.js (see supabase/SETUP.md). ORBIT works fine without an account.</div>';

function friendly(e) {
  if (e.offline) return e.message;
  const m = (e.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'Email or password is incorrect.';
  if (e.status === 429 || m.includes('rate limit')) return 'Too many attempts. Please wait a few minutes and try again.';
  if (m.includes('already')) return 'An account with this email already exists. Try signing in.';
  if (m.includes('expired') || m.includes('invalid')) return 'That code is invalid or has expired. Request a new one.';
  return `Something went wrong (code ${e.status}). Please try again.`;
}

// opts.cancellable: show a "Not now" link on every screen; resolves null when chosen.
export function runAuth(root, opts = {}) {
  return new Promise((done) => {
    const finish = () => done(session.getSession());

    const wire = () => {
      root.scrollTop = 0;
      root.querySelectorAll('[data-toggle]').forEach((b) => {
        b.onclick = () => {
          const input = b.parentElement.querySelector('input');
          const show = input.type === 'password';
          input.type = show ? 'text' : 'password';
          b.textContent = show ? 'Hide' : 'Show';
        };
      });
      root.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => views[b.dataset.go](); });
      const preview = $('[data-preview]', root);
      if (preview) preview.onclick = () => done({ preview: true });
      if (opts.cancellable) {
        root.insertAdjacentHTML('beforeend', '<p class="auth-foot"><button class="link" data-notnow>Not now</button></p>');
        $('[data-notnow]', root).onclick = () => done(null);
      }
    };

    // fn returns a validation message (string) to show, or nothing on success.
    const submit = (form, label, fn) => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const btn = $('[type=submit]', form);
        showMsg(form, '');
        setBusy(btn, true, label);
        try {
          const problem = await fn(form);
          if (problem) showMsg(form, problem);
        } catch (err) {
          showMsg(form, friendly(err));
        } finally {
          setBusy(btn, false, label);
        }
      };
    };

    const views = {
      login() {
        root.innerHTML = head('Welcome back', 'Sign in to continue.') + notice() +
          `<form novalidate>${field('email', 'Email', 'email', 'autocomplete="email" inputmode="email" maxlength="254"')}` +
          `${pwField('password', 'Password', 'current-password')}${msg}` +
          '<button class="btn btn-primary btn-block" type="submit">Sign in</button></form>' +
          '<p class="auth-foot"><button class="link" data-go="forgot">Forgot password?</button></p>' +
          '<p class="auth-foot">New here? <button class="link" data-go="register">Create an account</button></p>';
        wire();
        submit($('form', root), 'Sign in', async (f) => {
          const email = f.email.value.trim().toLowerCase();
          if (!isEmail(email)) return 'Enter a valid email address.';
          if (!f.password.value) return 'Enter your password.';
          if (!isConfigured()) return 'Backend not configured yet.';
          try {
            session.setFromApi(await api.signIn(email, f.password.value));
            finish();
          } catch (e) {
            if ((e.message || '').toLowerCase().includes('not confirmed')) {
              await api.resend(email).catch(() => {});
              return views.confirm({ email });
            }
            throw e;
          }
        });
      },

      register() {
        root.innerHTML = head('Create your account', 'Free, private, and yours.') + notice() +
          `<form novalidate>${field('name', 'Name (optional)', 'text', 'autocomplete="name" maxlength="60"')}` +
          `${field('email', 'Email', 'email', 'autocomplete="email" inputmode="email" maxlength="254"')}` +
          `${pwField('password', 'Password', 'new-password')}${pwField('confirm', 'Confirm password', 'new-password')}${msg}` +
          '<button class="btn btn-primary btn-block" type="submit">Create account</button></form>' +
          '<p class="auth-foot">Already registered? <button class="link" data-go="login">Sign in</button></p>';
        wire();
        submit($('form', root), 'Create account', async (f) => {
          const email = f.email.value.trim().toLowerCase();
          if (!isEmail(email)) return 'Enter a valid email address.';
          const issue = passwordIssue(f.password.value);
          if (issue) return issue;
          if (f.password.value !== f.confirm.value) return 'Passwords do not match.';
          if (!isConfigured()) return 'Backend not configured yet.';
          const d = await api.signUp(email, f.password.value, cleanName(f.name.value));
          if (d.access_token) { session.setFromApi(d); return finish(); }
          views.confirm({ email });
        });
      },

      confirm(ctx = {}) {
        root.innerHTML = head('Check your email', 'We sent a code to <b data-email></b>. Enter it below.') +
          `<form novalidate>${field('code', 'Code', 'text', 'inputmode="numeric" autocomplete="one-time-code" maxlength="8"')}${msg}` +
          '<button class="btn btn-primary btn-block" type="submit">Verify</button></form>' +
          '<p class="auth-foot"><button class="link" data-resend>Send a new code</button></p>' +
          '<p class="auth-foot"><button class="link" data-go="login">Back to sign in</button></p>';
        $('[data-email]', root).textContent = ctx.email;
        wire();
        const form = $('form', root);
        $('[data-resend]', root).onclick = async () => {
          try { await api.resend(ctx.email); showMsg(form, 'A new code was sent.', 'info'); }
          catch (e) { showMsg(form, friendly(e)); }
        };
        submit(form, 'Verify', async (f) => {
          const code = f.code.value.trim();
          if (!isCode(code)) return 'Enter the 6 to 8 digit code from the email.';
          session.setFromApi(await api.verify('signup', ctx.email, code));
          finish();
        });
      },

      forgot() {
        root.innerHTML = head('Reset password', 'Enter your email and we will send you a code.') +
          `<form novalidate>${field('email', 'Email', 'email', 'autocomplete="email" inputmode="email" maxlength="254"')}${msg}` +
          '<button class="btn btn-primary btn-block" type="submit">Send code</button></form>' +
          '<p class="auth-foot"><button class="link" data-go="login">Back to sign in</button></p>';
        wire();
        submit($('form', root), 'Send code', async (f) => {
          const email = f.email.value.trim().toLowerCase();
          if (!isEmail(email)) return 'Enter a valid email address.';
          if (!isConfigured()) return 'Backend not configured yet.';
          await api.recover(email);
          views.reset({ email, fresh: true });
        });
      },

      reset(ctx = {}) {
        root.innerHTML = head('Choose a new password', 'Enter the code from your email.') +
          `<form novalidate>${field('code', 'Code', 'text', 'inputmode="numeric" autocomplete="one-time-code" maxlength="8"')}` +
          `${pwField('password', 'New password', 'new-password')}${pwField('confirm', 'Confirm password', 'new-password')}${msg}` +
          '<button class="btn btn-primary btn-block" type="submit">Update password</button></form>' +
          '<p class="auth-foot"><button class="link" data-go="login">Back to sign in</button></p>';
        wire();
        const form = $('form', root);
        if (ctx.fresh) showMsg(form, 'If an account exists for that email, a code is on its way.', 'info');
        submit(form, 'Update password', async (f) => {
          if (!isCode(f.code.value.trim())) return 'Enter the 6 to 8 digit code from the email.';
          const issue = passwordIssue(f.password.value);
          if (issue) return issue;
          if (f.password.value !== f.confirm.value) return 'Passwords do not match.';
          const d = await api.verify('recovery', ctx.email, f.code.value.trim());
          await api.updatePassword(f.password.value, d.access_token);
          session.setFromApi(d);
          finish();
        });
      },
    };

    views.login();
  });
}
