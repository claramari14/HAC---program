import { useEffect, useState } from 'react';

export function useMidia(consulta: string): boolean {
  const obter = () => typeof window !== 'undefined' && !!window.matchMedia?.(consulta).matches;
  const [ok, setOk] = useState(obter);
  useEffect(() => {
    const m = window.matchMedia?.(consulta);
    if (!m) return;
    const f = () => setOk(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [consulta]);
  return ok;
}
