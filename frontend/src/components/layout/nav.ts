import { Home, Layers, ScanFace, Search, User } from 'lucide-react'

export const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/analyze', label: 'Analyze', icon: ScanFace },
  { to: '/looks', label: 'Looks', icon: Layers },
  { to: '/discover', label: 'Discover', icon: Search },
  { to: '/profile', label: 'Profile', icon: User },
] as const
