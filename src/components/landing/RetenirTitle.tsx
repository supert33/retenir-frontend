'use client'
import { Text } from '@react-three/drei'

export function RetenirTitle() {
  return (
    <group position={[0, 0, -80]}>
      <Text
        position={[0, 0, 0]}
        fontSize={20}
        letterSpacing={0.1}
        color="#ffffff"
        font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfMZhrib2Bg-4.ttf"
      >
        RETENIR
      </Text>
    </group>
  )
}
