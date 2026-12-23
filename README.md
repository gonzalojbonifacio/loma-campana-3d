# Loma Campana en 3D

Recorrido 3D de un yacimiento de Vaca Muerta, desde la exploración hasta la planta. Muestra el procedimiento, los materiales y los equipos de cada paso. Los cálculos responden cuando se cambia el diseño del pozo.

**Es una simulación de estudio.** El pozo modelo es ficticio. Los datos publicados y los supuestos están separados en el botón **Fuentes** de la página.

## Cómo abrirlo

Doble clic en `index.html`. Necesita internet, porque la librería 3D (three.js) y las letras se cargan de la web.

| Quiero | Cómo |
|---|---|
| Recorrer la obra | Elegir un paso a la izquierda, o las flechas del teclado |
| Mirar de otro lado | Arriba: Afuera, Bajo tierra, Pozo por dentro, Fractura, Microscopio, Planta, Piezas |
| Saber qué es algo | Tocarlo: se abre su ficha, con datos y a veces la pieza desarmada |
| Cambiar el diseño | Solapa **Cálculos** del paso |
| Ver todo seguido | Marcar **Seguir solo** |

## Qué incluye

- **19 pasos** en 5 fases: conocer, preparar, perforar, fracturar y producir. Cada uno explica qué se hace, por qué, el procedimiento, los riesgos, los materiales con cantidades y los cálculos.
- **7 escenas 3D.** La locación y el corte del subsuelo están a escala, salvo el diámetro de los pozos en el corte, que está agrandado para que se vea. El pozo por dentro está acortado.
- **15 piezas que se desarman:** trépano, motor de fondo, BOP, bomba de fractura, tapón, árbol de producción y otras.
- **18 controles de diseño**, con avisos si la cañería, la ventana de lodo o la presión no cumplen.

## Qué muestra el modelo

Diseño base: 4 pozos, rama horizontal de 2.500 m, 42 etapas, casing de 5½" y 23 lb/pie P110.

| Cambio | Presión en boca (psi) | Factor de estallido (mínimo 1,1) | Inversión por pozo | Valor actual neto |
|---|---|---|---|---|
| Diseño base | 11.211 | 1,30 | USD 10,7 M | USD 16,2 M |
| Reductor de fricción al 60 % en vez de 75 % | 14.281 | **1,02** | USD 11,0 M | USD 15,8 M |
| Bombear a 100 bbl/min | 14.419 | **1,01** | USD 11,5 M | USD 15,3 M |
| Lo mismo, con reductor al 85 % | 11.233 | 1,29 | USD 11,0 M | USD 15,8 M |
| Rama de 3.500 m | 12.118 | 1,20 | USD 13,3 M | USD 24,3 M |
| Rama de 5.000 m | 13.479 | **1,08** | USD 17,5 M | USD 36,2 M |

1. **El reductor de fricción protege la cañería.** Es un aditivo líquido, pero si rinde 15 puntos menos el casing deja de cumplir.
2. **La ventana de lodo es muy angosta.** En el tramo horizontal quedan 0,008 g/cm³ de margen. Si la presión de poros sube de 0,87 a 0,90 psi/pie, se cierra.
3. **El largo de la rama tiene un límite mecánico.** Cerca de 4.700 m la cañería de 23 lb/pie deja de cumplir. Con 26 lb/pie hay más margen.
4. **La logística manda en la fractura.** Una locación de 4 pozos usa 42.000 t de arena, unos 1.500 viajes de camión, y 252.000 m³ de agua en 23 días.

Los resultados económicos son ejercicios de estudio, antes del impuesto a las ganancias. No sirven para decidir inversiones.

## Cómo sé que los cálculos funcionan

`pruebas.html` corre 45 comprobaciones (doble clic para verlas):

- **Contra tablas:** estallido, colapso y tracción API de las cañerías usadas.
- **Contra otra cuenta:** la acumulada de producción se compara con una integración numérica, y la fractura cierra su balance de volumen.
- **Contra lo publicado:** metros por día, arena por pozo, costo por pie y petróleo final.
- **Extremos:** 192 combinaciones de controles sin valores rotos.

También se recorrieron los 19 pasos en las escenas con todos los controles al mínimo y al máximo, sin errores. Se probó en tamaño de computadora, tableta y celular simulados, en claro y oscuro, y abriendo el archivo directamente en Edge. No se probó en un celular real.

## Cómo está armado

| Archivo | Qué hace |
|---|---|
| `src/01_calculos.js` | Todas las fórmulas, sin nada de 3D. Conviene empezar por acá |
| `src/09_textos.js` | Pasos, fichas, fuentes y supuestos |
| `src/03` a `08` | Las escenas 3D, hechas con formas básicas, sin modelos descargados |
| `src/10` y `11` | Gráficos, controles y cámara |
| `armar.py` | Une todo en `index.html` |

Después de cambiar algo en `src/`:

```powershell
python armar.py --abrir
```

## Decisiones del modelo

- **Pozo base:** cañerías de 13⅜", 9⅝" y 5½", una arquitectura publicada para Vaca Muerta. El conductor y las profundidades de cada zapato son supuestos.
- **Fractura con modelo PKN:** es simple y se puede seguir a mano. Las fracturas reales son más irregulares.
- **Caudal inicial ajustado** para llegar al petróleo final que publica Enverus. No es un pronóstico independiente.
- **Riesgos ambientales y sismos inducidos:** se mencionan en los pasos, pero no se calculan.

## Limitaciones

- Las profundidades de cada formación son supuestas. El orden y el espesor de Vaca Muerta salen de lo publicado.
- El gradiente de 0,87 psi/pie salió del resumen de un buscador y **no lo pude verificar** en el trabajo original. Es el dato que más conviene confirmar, porque de él depende la ventana de lodo.
- La superficie del bloque difiere según la fuente: 395 km² en el artículo geológico y 290 km² en la prensa.
- La producción por pozo no depende de la cantidad de arena ni de la interferencia entre pozos. El modelo solo avisa si las fracturas se superponen.
- La planta y la locación son representativas. No copian instalaciones reales.

## Fuentes principales

- [Geología de Loma Campana, YPF y Chevron, Revista de la Asociación Geológica Argentina, 2018](https://revista.geologica.org.ar/raga/article/download/178/231/567)
- [Tenaris, casing Wedge 625 en Vaca Muerta](https://www.tenaris.com/media/ilwg14ed/wedge625-5mil-feet-vaca-muerta.pdf)
- [Journal of Petroleum Technology, curva de aprendizaje en Vaca Muerta, 2018](https://jpt.spe.org/vaca-muerta-rising-trip-along-learning-curve)
- [Diario Río Negro, 100.000 barriles por día, 2026](https://www.rionegro.com.ar/energia/record-en-vaca-muerta-loma-campana-llego-a-los-100-mil-barriles-4430497/)

La lista completa está en el botón **Fuentes**.
