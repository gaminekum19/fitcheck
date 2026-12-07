import { MotionConfig } from 'framer-motion'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { Home } from '@/pages/Home'
import { AffiliateDisclosure, Privacy } from '@/pages/Legal'
import { NotFound } from '@/pages/NotFound'
import { Login } from '@/pages/Login'
import { Analyze } from '@/pages/Analyze'
import { Looks } from '@/pages/Looks'
import { Discover } from '@/pages/Discover'
import { Profile } from '@/pages/Profile'
import { History } from '@/pages/History'
import { AuthProvider } from '@/components/AuthProvider'
import { RequireAuth } from '@/components/RequireAuth'
import { Status } from '@/pages/Status'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="analyze" element={<RequireAuth><Analyze /></RequireAuth>} />
            <Route path="looks" element={<RequireAuth><Looks /></RequireAuth>} />
            <Route path="discover" element={<Discover />} />
            <Route path="profile" element={<RequireAuth><Profile /></RequireAuth>} />
            <Route path="profile/history" element={<RequireAuth><History /></RequireAuth>} />
            <Route path="login" element={<Login />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="affiliate-disclosure" element={<AffiliateDisclosure />} />
            <Route path="status" element={<Status />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  )
}
