import { Suspense } from 'react'
import ServicesContent from './services-content'

export default function ServicesPage() {
  return (
    <Suspense fallback={<p>Loading services...</p>}>
      <ServicesContent />
    </Suspense>
  )
}