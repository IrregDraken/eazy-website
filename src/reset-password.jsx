import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import './reset-password.css';

const API_BASE = (import.meta.env.VITE_EAZY_API_URL || 'https://api.eazy.name.ng/v1').replace(/\\/+$/, '');
async function apiPost(path, body) {
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload?.error?.message || 'Password recovery is temporarily unavailable.');
  }
  return payload.data ?? payload;
}

export default function ResetPassword() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const code = params.get('oobCode');
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [confirm,setConfirm] = useState('');
  const [visible,setVisible] = useState(false);
  const [busy,setBusy] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [complete,setComplete] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (mode !== 'resetPassword' || !code) {
        if (active) { setError('This recovery link is incomplete or invalid. Request a new link from the Eazy app.'); setBusy(false); }
        return;
      }
      try {
        const result = await apiPost('/auth/password-reset/verify', { oobCode: code });
        const address = result.email;
        if (active) setEmail(address);
      } catch {
        if (active) setError('This recovery link has expired or has already been used. Request a new link from the Eazy app.');
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => { active = false; };
  }, [mode,code]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password.length < 8) return setError('Use at least 8 characters for your new password.');
    if (password !== confirm) return setError('The passwords do not match.');
    setSaving(true);
    try {
      await apiPost('/auth/password-reset/confirm', { oobCode: code, newPassword: password });
      setComplete(true);
    } catch (e) {
      setError(e?.message || 'We could not reset your password. Request a fresh recovery link and try again.');
    } finally { setSaving(false); }
  }

  return <main className="recovery-page">
    <header className="recovery-header"><a href="/" className="recovery-brand"><span className="recovery-mark">E</span>Eazy</a><span>ACCOUNT SECURITY</span></header>
    <section className="recovery-card">
      <div className="recovery-icon">{complete ? <CheckCircle2/> : <LockKeyhole/>}</div>
      <p className="recovery-kicker">EAZY ACCOUNT RECOVERY</p>
      <h1>{complete ? 'Password updated.' : 'Reset your password.'}</h1>
      <p className="recovery-copy">{complete ? 'Your Eazy password has been changed. You can now sign in with your new password.' : 'Choose a new password to securely get back into your Eazy account.'}</p>
      {busy ? <div className="recovery-loading">Checking your secure recovery link…</div> : complete ? <a className="recovery-submit" href="https://www.eazy.name.ng/">Return to Eazy</a> : error && !email ? <div className="recovery-error">{error}</div> : <form onSubmit={submit}>
        <label>Email address</label><input value={email} readOnly className="recovery-email"/>
        <label htmlFor="new-password">New password</label>
        <div className="recovery-password"><input id="new-password" type={visible?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" required minLength={8}/><button type="button" onClick={()=>setVisible(!visible)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff/>:<Eye/>}</button></div>
        <label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" type={visible?'text':'password'} value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password" required minLength={8}/>
        {error && <div className="recovery-error">{error}</div>}
        <button className="recovery-submit" disabled={saving}>{saving?'Updating password…':'Update password'}</button>
      </form>}
      <div className="recovery-security"><ShieldCheck size={16}/> Your recovery link is private and can only be used once.</div>
    </section>
    <footer className="recovery-footer"><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/support/">Support</a><span>© Eazy</span></footer>
  </main>;
}
