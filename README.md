# Calculadora óptima IB vs. PAU / EBAU (España)

Herramienta web **gratuita, open-source y 100% en el navegador** para comparar cuál es tu mejor **nota de admisión a la universidad en España (sobre 14)** entre las vías:

- **Opción 1:** Solo PAU/EBAU (Bachillerato español)
- **Opción 2:** Solo IB (nota de acceso, sin subir nota)
- **Opción 3:** IB + las 2 mejores materias extra (reconocidas UNEDasiss / PCE / fase de admisión PAU, según lo que admita tu universidad)

> ⚠️ **Vigencia:** orientado a la convocatoria 2026/2027 (admisión 2027/2028). Normativa base: RD 534/2024 y Orden EFD/550/2025. Si cambian normativas, tablas o tasas, abre un issue o PR.

## Qué hace
- Calcula la nota de acceso IB con la fórmula vigente por materia (Orden EFD/550/2025): conversión `nota IB (1–7) → 5–10` y acceso = `ROUND(3 + media(6), 3)`. **TOK/EE no entra en el acceso**.
- Calcula la nota de acceso PAU: `0,6·NMB + 0,4·fase obligatoria`.
- Suma hasta 4 puntos (2 mejores materias, ponderación 0/0,1/0,2, solo si nota ≥ 5), sin doble conteo de la misma materia entre fuentes.
- Estima el **coste real** (lo presentado/solicitado) y un coste de referencia “solo ganadoras”.
- Funciona offline en tu navegador: **no guarda ni envía datos personales**.

## Ejecutar en local
```bash
npm install
npm run dev      # desarrollo
npm run test     # tests de dominio (incluye casos de regresión del Excel)
npm run build    # build estático
npm run preview  # previsualizar build
```

## Validación
La lógica está portada del Excel `Calculadora_IB_vs_PAU_Fase1-v2.xlsx` (Fase 1). Los tests en `tests/domain.test.ts` reproducen:
- conversión IB por materia (2→5 … 7→10) y redondeos,
- caso ejemplo por defecto del Excel,
- 3 regresiones: empate, IB no válido / PAU < 4, y deduplicado de materia con espacios + obligatoria excluida.

## Datos pendientes de confirmar (importante)
Las **tasas UNEDasiss y de CCAA** se dejan como “pendiente” por defecto porque varían y la web oficial de UNEDasiss las publica en imagen (no en texto estructurado estable). En la app puedes editarlas en “Parámetros y tasas”.
- Fechas UNEDasiss 2027 (consultadas): acreditación abre 4 feb y cierra 30 nov; PCE mayo/jun solicitud 16 mar–28 abr, exámenes 24–28 mayo; PCE sep solicitud 1–22 jul, exámenes 2–8 sep. *Confirmar siempre en UNEDasiss.*
- Validez PCE/reconocimientos: revisar la norma/FAQ vigente (hay matices entre 2 cursos / 3 cursos según documento y fecha).

## SEO / despliegue (GitHub Pages)
- Metadatos SEO/OG + JSON-LD en `index.html`.
- `public/robots.txt` y `public/sitemap.xml` (configurado para `pan-devs/IB-marks`).
- Workflow incluido: `.github/workflows/deploy.yml` (despliega en push a `main`).
- En GitHub: **Settings → Pages → Source: GitHub Actions**.
- Tras publicar: verifica el dominio en **Google Search Console** y envía `sitemap.xml`.

## Transparencia y autoría
Este proyecto ha sido ideado y supervisado por su autor, y desarrollado con la asistencia de herramientas de Inteligencia Artificial. Los algoritmos de cálculo y los datos normativos han sido revisados manualmente de forma orientativa, pero se recomienda contrastar siempre cualquier trámite oficial con UNEDasiss, el Ministerio de Educación o tu universidad de destino.

## Aviso legal
Herramienta meramente orientativa. Los autores no se hacen responsables de posibles errores en los cálculos, datos desactualizados o cambios oficiales de última hora. No es asesoramiento oficial.

## Licencia
**CC BY-NC 4.0** (Creative Commons Atribución-NoComercial 4.0 Internacional). Ver `LICENSE`.
- Uso no comercial.
- Obligatoria la atribución al autor original y enlace al repositorio.
- Se distribuye “TAL CUAL” (AS IS), sin garantías.
