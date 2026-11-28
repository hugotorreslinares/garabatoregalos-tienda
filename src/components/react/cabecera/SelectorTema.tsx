import { useEffect, useState } from 'react';
import labels from '../../../labels.json';

type Tema = 'sistema' | 'claro' | 'oscuro';

// 'sistema' quita la preferencia guardada y vuelve a seguir el tema del equipo.
function aplicarTema(tema: Tema): void {
  if (tema === 'sistema') {
    delete document.documentElement.dataset.tema;
  } else {
    document.documentElement.dataset.tema = tema;
  }
}

export default function SelectorTema() {
  const [tema, setTema] = useState<Tema>('sistema');

  useEffect(() => {
    setTema((localStorage.getItem('tema') as Tema | null) ?? 'sistema');
  }, []);

  function cambiar(nuevo: Tema): void {
    setTema(nuevo);
    localStorage.setItem('tema', nuevo);
    aplicarTema(nuevo);
  }

  return (
    <label className="tema">
      {labels.tema.etiqueta}
      <select value={tema} onChange={(evento) => cambiar(evento.currentTarget.value as Tema)}>
        <option value="sistema">{labels.tema.sistema}</option>
        <option value="claro">{labels.tema.claro}</option>
        <option value="oscuro">{labels.tema.oscuro}</option>
      </select>
    </label>
  );
}
