import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Cookies from 'js-cookie'

export default function Home() {
  const router = useRouter()
  useEffect(() => {
    if (Cookies.get('token')) {
      router.replace('/dashboard')
    } else {
      router.replace('/login')
    }
  }, [])
  return null
}
