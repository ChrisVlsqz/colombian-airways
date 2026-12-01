# Conectividad de vuelos y escalas

## Reglas

- Bogotá es el hub nacional; Medellín es el segundo hub para conexiones internacionales.
- Hay vuelos nacionales directos entre Bogotá y cada ciudad colombiana. Medellín, Cali, Barranquilla, Bucaramanga, Pereira, San Andrés, Cartagena y Santa Marta también conectan directamente entre sí.
- Las rutas internacionales directas existen únicamente entre destinos internacionales habilitados y Bogotá o Medellín. Las ciudades secundarias conectan con el exterior por Bogotá.
- La búsqueda combina vuelos directos y opciones de un solo transbordo. Valida continuidad de ciudad y tiempo entre vuelos; los parámetros `TIEMPO_MINIMO_ESCALA_MINUTOS` y `TIEMPO_MAXIMO_ESCALA_MINUTOS` se inicializan en 60 y 360.
- Cada ruta guarda su frecuencia mínima diaria. El generador crea esa cantidad en cada sentido y distribuye las salidas en el día. Con el catálogo de 32 ciudades colombianas y 5 destinos internacionales se planifican 496 vuelos diarios (14 880 en 30 días). Cada ruta Bogotá ↔ ciudad secundaria tiene dos vuelos diarios por sentido.
- Horarios para Bogotá ↔ secundarias: Bogotá → secundaria sale 07:00 y 14:00; secundaria → Bogotá sale 05:00 y 12:00. Las rutas a ciudades importantes/turísticas distribuyen sus seis frecuencias desde Bogotá y las tres frecuencias de la red importante entre mañana, tarde y noche.

## Aplicar y poblar

1. Aplicar la migración `supabase/migrations/20261201213537_flight_connectivity_itineraries.sql` con el flujo de migraciones del proyecto.
2. Copiar `.env.example` a `.env.local` y configurar `DATABASE_URL` con la conexión de Supabase.
3. Generar un reporte sin persistir cambios:

   ```powershell
   pnpm exec tsx scripts/poblar-red-aerea.ts --dias=30
   ```

4. Tras revisar el reporte, ejecutar el seeding:

   ```powershell
   pnpm exec tsx scripts/poblar-red-aerea.ts --ejecutar --dias=30
   ```

   `--dias` acepta un valor de 1 a 90. El script escribe ciudades del catálogo, aeropuertos, rutas permitidas y vuelos. No crea ni modifica usuarios, reservas, tiquetes, pagos o movimientos financieros. En modo de ejecución desactiva vuelos programados legados sin ruta y sin tiquetes activos; los vuelos con tiquetes activos se conservan.

## Validación

```powershell
pnpm test
pnpm exec tsc --noEmit --incremental false --pretty false
```

El seeder además verifica en una transacción que cada combinación ruta/fecha cumpla su frecuencia mínima y revierte el trabajo si detecta una brecha. Para revisar conteos manualmente después de poblar:

```sql
SELECT r.origen_id, r.destino_id, r.tipo, v.fecha_salida,
       count(v.id) AS vuelos, r.frecuencia_diaria_minima AS minimo
FROM public.ruta_aerea r
LEFT JOIN public.vuelo v ON v.ruta_id = r.id
  AND v.estado = 'PROGRAMADO'
  AND v.fecha_salida >= current_date
  AND v.fecha_salida < current_date + 30
WHERE r.activa
GROUP BY r.id, r.origen_id, r.destino_id, r.tipo,
         v.fecha_salida, r.frecuencia_diaria_minima
ORDER BY v.fecha_salida, r.origen_id, r.destino_id;
```

Los casos de conectividad (Yopal–Sincelejo vía Bogotá, Cartagena–Santa Marta, frecuencias domésticas e internacionales, y ausencia de Cali–Miami directo) están cubiertos por las pruebas unitarias del módulo `lib/vuelos/red-aerea.ts`.
