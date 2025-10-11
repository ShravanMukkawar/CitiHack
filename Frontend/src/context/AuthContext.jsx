import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { auth, db } from '../firebase'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null)
        setRole(null)
        setLoading(false)
        return
      }
      setUser(firebaseUser)
      // Fetch role from Firestore at users/{uid}
      const ref = doc(db, 'users', firebaseUser.uid)
      let snap = await getDoc(ref)
      let data = snap.exists() ? snap.data() : null
      if (!data?.role) {
        // If no role, set to student by default
        await setDoc(ref, { role: 'student' }, { merge: true })
        snap = await getDoc(ref)
        data = snap.exists() ? snap.data() : null
      }
      setRole(data?.role ?? 'student')
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const value = useMemo(() => ({ user, role, loading, signOut: () => signOut(auth), setRoleSafely: setRole }), [user, role, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

// Helper to persist role after signup if needed
export async function saveUserRole(uid, role) {
  await setDoc(doc(db, 'users', uid), { role }, { merge: true })
}



