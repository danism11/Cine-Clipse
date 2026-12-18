'use client';

import { createContext, useState } from 'react';

// La consulta de sesiones no incluye el póster. Conservamos solo la portada
// elegida durante la navegación, sin guardar nada en la reserva.
export const Artwork = createContext(null);

export default function ArtworkProvider({ children }) {
  const [cover, setCover] = useState(null);
  return <Artwork.Provider value={{ cover, setCover }}>{children}</Artwork.Provider>;
}
