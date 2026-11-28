import labels from '../../../labels.json';
import type { Metricas } from '../../../lib/metricas';
import { formatearPrecio, type Regional } from '../../../lib/formato';

type Props = {
  readonly metricas: Metricas;
  readonly regional: Regional;
};

export default function ResumenPanel({ metricas, regional }: Props) {
  return (
    <div>
      <h2>{labels.admin.resumen}</h2>
      <dl className="metricas">
        <div>
          <dt>{labels.admin.pedidosPagados}</dt>
          <dd>{metricas.pagados}</dd>
        </div>
        <div>
          <dt>{labels.admin.pedidosPendientes}</dt>
          <dd>{metricas.pendientes}</dd>
        </div>
        <div>
          <dt>{labels.admin.ventasTotales}</dt>
          <dd>{formatearPrecio(metricas.ventas, regional)}</dd>
        </div>
      </dl>
      <h3>{labels.admin.ventasUltimos7}</h3>
      <ul className="lista">
        {metricas.ventasPorDia.map((dia) => (
          <li key={dia.dia} className="fila-admin">
            <p>{dia.dia}</p>
            <p>{formatearPrecio(dia.ventas, regional)}</p>
          </li>
        ))}
      </ul>
      <h3>{labels.admin.respaldo}</h3>
      <p className="ayuda">{labels.admin.respaldoAyuda}</p>
    </div>
  );
}
