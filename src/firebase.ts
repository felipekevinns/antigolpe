import { initializeApp } from 'firebase/app'

// Esta configuração é pública por natureza (todo site Firebase a expõe no navegador).
const firebaseConfig = {
  apiKey: 'AIzaSyAaJVH_JGHbWaKXohzg7tt1UW6u_axKxWI',
  authDomain: 'iaantigolpe.firebaseapp.com',
  projectId: 'iaantigolpe',
  storageBucket: 'iaantigolpe.firebasestorage.app',
  messagingSenderId: '994606126912',
  appId: '1:994606126912:web:9405f361481d857db78ca5',
}

export const app = initializeApp(firebaseConfig)
