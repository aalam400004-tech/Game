// Firebase pieces used by index.html and admin.html, exposed as window.FBX
export { initializeApp } from 'firebase/app';
export { getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, connectAuthEmulator, signInWithCredential } from 'firebase/auth';
export { getFirestore, connectFirestoreEmulator, doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, writeBatch, query, where, orderBy, limit, increment, arrayUnion, serverTimestamp, Timestamp, getCount, getAggregate, sum, deleteField } from 'firebase/firestore/lite';
