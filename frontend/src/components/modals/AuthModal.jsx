import { useState } from 'react';
import Modal, { ModalHeader } from './Modal';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';

/**
 * Sign in / create account modal.
 * @param {{ initialTab?: 'login' | 'register' }} props
 */
export default function AuthModal({ initialTab = 'login' }) {
  const [tab, setTab] = useState(initialTab);
  const [busyForm, setBusyForm] = useState(null);

  const { login, register } = useAuth();
  const { closeModal } = useModal();
  const { showNotification } = useToast();

  const isLogin = tab === 'login';

  const handleLogin = async (event) => {
    event.preventDefault();
    if (busyForm) return;

    const form = new FormData(event.currentTarget);
    setBusyForm('login');
    try {
      await login({ email: form.get('email'), password: form.get('password') });
      closeModal();
    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setBusyForm(null);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    if (busyForm) return;

    const form = new FormData(event.currentTarget);
    setBusyForm('register');
    try {
      await register({
        name: form.get('name'),
        email: form.get('email'),
        password: form.get('password'),
      });
      closeModal();
    } catch (error) {
      showNotification(error.message, 'error');
    } finally {
      setBusyForm(null);
    }
  };

  return (
    <Modal id="auth-modal" labelledBy="auth-modal-title" onClose={closeModal}>
      <ModalHeader
        titleId="auth-modal-title"
        title={isLogin ? 'Sign in' : 'Create account'}
        subtitle="Save books to your shelves and track your reading."
        onClose={closeModal}
      />

      <div className="auth-tabs" role="tablist">
        <button
          type="button"
          className={`auth-tab${isLogin ? ' active' : ''}`}
          data-form="login"
          role="tab"
          aria-selected={isLogin}
          onClick={() => setTab('login')}
        >
          Sign in
        </button>
        <button
          type="button"
          className={`auth-tab${!isLogin ? ' active' : ''}`}
          data-form="register"
          role="tab"
          aria-selected={!isLogin}
          onClick={() => setTab('register')}
        >
          Create account
        </button>
      </div>

      <form
        id="login-form"
        className={`auth-form${isLogin ? ' active' : ''}`}
        onSubmit={handleLogin}
      >
        <div className="form-group">
          <label htmlFor="login-email">Email</label>
          <input type="email" id="login-email" name="email" autoComplete="email" required />
        </div>
        <div className="form-group">
          <label htmlFor="login-password">Password</label>
          <input
            type="password"
            id="login-password"
            name="password"
            autoComplete="current-password"
            required
          />
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={busyForm === 'login'}>
          {busyForm === 'login' ? (
            <>
              <i className="fas fa-circle-notch fa-spin" /> Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </form>

      <form
        id="register-form"
        className={`auth-form${!isLogin ? ' active' : ''}`}
        onSubmit={handleRegister}
      >
        <div className="form-group">
          <label htmlFor="register-name">Name</label>
          <input type="text" id="register-name" name="name" autoComplete="name" required />
        </div>
        <div className="form-group">
          <label htmlFor="register-email">Email</label>
          <input type="email" id="register-email" name="email" autoComplete="email" required />
        </div>
        <div className="form-group">
          <label htmlFor="register-password">Password</label>
          <input
            type="password"
            id="register-password"
            name="password"
            autoComplete="new-password"
            required
          />
        </div>
        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={busyForm === 'register'}
        >
          {busyForm === 'register' ? (
            <>
              <i className="fas fa-circle-notch fa-spin" /> Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>
    </Modal>
  );
}
