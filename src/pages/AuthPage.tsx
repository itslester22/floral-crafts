import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

export const AuthPage: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const passwordChecks = [
    { label: 'At least 8 characters', valid: password.length >= 8 },
    { label: 'An uppercase and a lowercase letter', valid: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: 'A number', valid: /\d/.test(password) },
    { label: 'A special character', valid: /[^A-Za-z0-9]/.test(password) },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSignUp && passwordChecks.some((check) => !check.valid)) {
      setError('Use at least 8 characters, with uppercase and lowercase letters, a number, and a special character. Passwords are case-sensitive.');
      return;
    }
    if (!auth || !db) {
      setError('Firebase is not initialized. Please verify configuration keys.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (isSignUp) {
        // Create user in Firebase Auth
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        const uid = credential.user.uid;

        // Create user document in Firestore 'users' collection
        const newUserDoc = {
          id: uid,
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${username.trim()}`,
          bio: bio.trim() || 'Florist & handmade craft creator.',
          followersCount: 0,
          followingCount: 0,
          isSeller: true,
          storeName: `${name.trim()}'s Shop`,
          rating: 5.0,
          reviewsCount: 0
        };

        await setDoc(doc(db, 'users', uid), newUserDoc);
        
        // Save user context locally as fallback / sync
        localStorage.setItem('profile_active_uid', uid);
      } else {
        // Log in user
        const credential = await signInWithEmailAndPassword(auth, email, password);
        localStorage.setItem('profile_active_uid', credential.user.uid);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('The email address is already in use.');
      } else if (err.code === 'auth/invalid-credential') {
        setError('Invalid email or password.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password must meet the character and case requirements shown above.');
      } else {
        setError(err.message || 'An error occurred during authentication.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      {/* Blurred background cards list to look like Pinterest Grid */}
      <div className="auth-background-grid">
        <div className="bg-col"><div className="bg-card"></div><div className="bg-card"></div></div>
        <div className="bg-col"><div className="bg-card"></div><div className="bg-card"></div></div>
        <div className="bg-col"><div className="bg-card"></div><div className="bg-card"></div></div>
        <div className="bg-col"><div className="bg-card"></div><div className="bg-card"></div></div>
      </div>

      <div className="auth-card animate-fade-in">
        {/* App Logo */}
        <div className="auth-logo-container">
          <img src="./favicon.png" alt="Floral Crafts" width="40" height="40" style={{ borderRadius: '10px' }} />
        </div>

        <h1 className="auth-title">Welcome to Floral Crafts</h1>
        <p className="auth-subtitle">Find and purchase unique handmade goods & services</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {isSignUp && (
            <>
              <div className="form-group">
                <label htmlFor="name-input">Full Name</label>
                <input
                  type="text"
                  id="name-input"
                  className="form-input"
                  placeholder="e.g. Lily Green"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="username-input">Username Handle</label>
                <input
                  type="text"
                  id="username-input"
                  className="form-input"
                  placeholder="e.g. lilyflowers"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email-input">Email Address</label>
            <input
              type="email"
              id="email-input"
              className="form-input"
              placeholder="e.g. user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password-input">Password</label>
            <input
              type="password"
              id="password-input"
              className="form-input"
              placeholder={isSignUp ? 'Create a case-sensitive password' : 'Enter your case-sensitive password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={isSignUp ? 8 : undefined}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
            />
          </div>

          {isSignUp && (
            <ul className="password-requirements" aria-label="Password requirements" aria-live="polite">
              {passwordChecks.map((check) => (
                <li key={check.label} className={check.valid ? 'is-valid' : ''}>
                  <span aria-hidden="true">{check.valid ? '✓' : '○'}</span>
                  {check.label}
                </li>
              ))}
              <li className="password-case-note">Passwords are case-sensitive.</li>
            </ul>
          )}
          {!isSignUp && <p className="password-case-note">Passwords are case-sensitive. Enter it exactly as created.</p>}

          {isSignUp && (
            <>

              <div className="form-group">
                <label htmlFor="bio-input">About Me (Bio)</label>
                <input
                  type="text"
                  id="bio-input"
                  className="form-input"
                  placeholder="Tell buyers about your crafts..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            </>
          )}

          <button type="submit" className="primary auth-submit-btn" disabled={loading}>
            {loading ? 'Processing...' : isSignUp ? 'Create Account' : 'Log In'}
          </button>
        </form>

        <div className="auth-toggle-text">
          {isSignUp ? 'Already have an account?' : "Don't have an account yet?"}{' '}
          <button
            type="button"
            className="auth-toggle-btn"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError('');
            }}
          >
            {isSignUp ? 'Log In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
};
