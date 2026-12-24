import { BookHeart, GraduationCap, HeartPulse, Shapes, Sprout, Users, Wallet } from 'lucide-react'

const icons = {
  education: GraduationCap, money: Wallet, faith: BookHeart,
  health: HeartPulse, relationships: Users, personal: Sprout,
}

export default function CategoryIcon({ id, color }: { id: string; color: string }) {
  const Icon = icons[id as keyof typeof icons] ?? Shapes
  return <Icon size={24} style={{ color }} aria-hidden="true" />
}