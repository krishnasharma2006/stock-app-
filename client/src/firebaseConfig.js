import { initializeApp } from 'firebase/app'
import { getFirestore as _getFirestore } from 'firebase/firestore'
import { getAuth as _getAuth } from 'firebase/auth'
import { getFunctions as _getFunctions } from 'firebase/functions'

let app

export function initFirebase() {
  if (app) return app

  // Firebase config provided by the user
  const firebaseConfig = {
    apiKey: "AIzaSyDHti1eT1ddts47F6n_5qThHupR_LYsbLA",
    authDomain: "artisanstock-21dc6.firebaseapp.com",
    projectId: "artisanstock-21dc6",
    storageBucket: "artisanstock-21dc6.firebasestorage.app",
    messagingSenderId: "933645651880",
    appId: "1:933645651880:web:9003e8e1989f718c65979d",
    measurementId: "G-C0JQLHE21F"
  }

  app = initializeApp(firebaseConfig)

  // Initialize analytics only in browser contexts
  try {
    if (typeof window !== 'undefined') {
      // dynamic import to avoid loading analytics in non-browser environments
      import('firebase/analytics').then(({ getAnalytics }) => {
        try { getAnalytics(app) } catch (e) { /* ignore analytics errors */ }
      }).catch(() => {})
    }
  } catch (e) {
    // ignore
  }

  return app
}

export function getFirestore() {
  if (!app) throw new Error('Firebase not initialized')
  return _getFirestore(app)
}

export function getAuth() {
  if (!app) throw new Error('Firebase not initialized')
  return _getAuth(app)
}

export function getFunctions() {
  if (!app) throw new Error('Firebase not initialized')
  return _getFunctions(app)
}
