# MOO-197 · Investigación: cómo saber si un modelo de razonamiento «está seguro»

Fuentes leídas el **2026-12-12**. Cada afirmación lleva su URL; lo que no la lleva está marcado como *razonamiento
propio*. Supuesto de lectura: las «~30 filas» son el conjunto etiquetado entero. Para esta segunda pasada solo cuentan
las que Clef deja en la franja **exige criterio** (0,20 < p < 0,80), así que la muestra útil es menor que 30.

## Resumen

- **La confianza verbalizada** (pedir un número) es barata (×1), pero tiende a la sobreconfianza
  ([Xiong et al.](https://arxiv.org/abs/2306.13063)). En los modelos de razonamiento, la calibración media mejora en
  33 de 36 configuraciones ([Yoon et al.](https://arxiv.org/abs/2505.14489)), pero siguen diciendo más del 85 % de
  confianza justo en las respuestas incorrectas ([Mei et al.](https://arxiv.org/abs/2506.18183)).
- **La autoconsistencia** (N muestras y tasa de acuerdo) cuesta ×N. Con un muestreo moderado queda por detrás de la
  verbalizada, y un híbrido de las dos con solo 2 muestras supera a cada señal por separado
  ([Del et al., 2026](https://arxiv.org/abs/2603.19118)).
- **Los logprobs de la respuesta** no tienen calibración verificada tras razonar (no hemos leído ningún estudio), y
  casi ninguna API de razonamiento los da: OpenAI los niega en GPT-6 Astra, en lo leído de la API de Anthropic no
  aparecen y en Ollama Cloud no están documentados (§3).
- **Las cascadas y el aplazamiento** ([FrugalGPT](https://arxiv.org/abs/2305.05176),
  [Trust or Escalate](https://arxiv.org/abs/2407.18370)) son justo nuestro patrón: aceptar si la puntuación supera
  un umbral y escalar si no. Fijar ese umbral con garantía exige muchos datos etiquetados.
- **30 filas no pueden certificar «ningún error confiado»; solo pueden refutarlo.** Con 0 errores en n filas
  resueltas, la cota superior exacta al 95 % del error es 1 − 0,05^(1/n): ≈ 18 % con 15 resueltas (*cálculo propio*;
  la [regla del tres](https://en.wikipedia.org/wiki/Rule_of_three_(statistics)), 3/n, solo es buena con n > 30).
- **Recomendación:** una regla fija de antemano y sin parámetros que ajustar. k = 5 muestras del modelo de
  razonamiento, con tercera salida «no estoy seguro». Se resuelve solo si las 5 coinciden con confianza máxima; si no,
  la fila sigue en exige criterio.
- **Coste:** en Ollama Cloud, gpt-oss:120b cuesta 0,15 $/M de entrada y 0,60 $/M de salida
  ([precios](https://ollama.com/pricing)). Con los tamaños supuestos en §3.3, 5 muestras cuestan unos 0,007 $ por
  hallazgo, dentro de los 0,05 $ por PR si la franja trae pocos hallazgos.

## 1. Cómo se mide si un modelo generativo «está seguro»

### 1.1 Confianza verbalizada (pedir un número o una categoría)

- **Qué es.** El modelo devuelve la respuesta y una confianza: por ejemplo «Answer: … Confidence: …» con diez
  categorías de 0,0 a 1,0 ([Yoon et al.](https://arxiv.org/html/2505.14489v2)), o un porcentaje de 0 a 100 en
  etiquetas XML ([Zeng et al.](https://arxiv.org/html/2504.06564v3)).
- **Calibración general.** Los LLM tienden a la sobreconfianza al verbalizar; ayudan el muestreo y la consistencia,
  pero ninguna técnica gana siempre ([Xiong et al., ICLR 2024](https://arxiv.org/abs/2306.13063)). Con RLHF, la
  verbalizada calibra mejor que las probabilidades condicionales, con un ECE un 50 % menor en relativo
  ([Tian et al.](https://arxiv.org/abs/2305.14975)). En SimpleQA quedan «well below the line y=x», sobreconfiados
  ([Wei et al.](https://arxiv.org/html/2411.04368)).
- **Modelos de razonamiento.**
  - Seis modelos (R1-Distill-Qwen, QwQ, OR1-Preview, GLM-Z1, EXAONE-Deep y Qwen3 en modo thinking) calibran mejor
    que sus homólogos sin razonamiento en 33 de 36 configuraciones. La mejora viene de explorar alternativas y
    retroceder, pero aun así casi nunca bajan del 55 % ([Yoon et al.](https://arxiv.org/html/2505.14489v2)).
  - En factualidad la mejora es menos consistente. Los modelos SFT pequeños calibran peor que los instruct y los
    entrenados con RL calibran mejor. Los de razonamiento casi nunca dicen «no lo sé» y dan más confianza cuando
    razonan menos ([Zeng et al.](https://arxiv.org/html/2504.06564v3)).
  - Son típicamente sobreconfiados: más del 85 % de confianza «particularly for incorrect responses», y más cuanto
    más razonan. La introspección mejora o3-mini y DeepSeek-R1, pero empeora Claude 3.7 Sonnet
    ([Mei et al.](https://arxiv.org/abs/2506.18183)).
- **Coste:** ×1 (pocos tokens de salida). **Fallos:** sobreconfianza en los errores, poca resolución en la zona alta.
- **Matiz para nosotros** (*razonamiento propio*): los papers miden ECE, Brier y AUROC. Nuestra métrica es el
  **riesgo selectivo**, el error entre las respuestas aceptadas. Que un modelo esté «mejor calibrado» en media no
  implica que no tenga errores confiados.

### 1.2 Autoconsistencia: muestreo repetido y tasa de acuerdo

- **Qué es.** Se muestrean varios caminos de razonamiento y se elige la respuesta más frecuente
  ([Wang et al.](https://arxiv.org/abs/2203.11171)). La frecuencia de esa respuesta sirve como confianza. SimpleQA
  responde 100 veces a temperatura 1, y en ese análisis o1-preview es el mejor calibrado
  ([Wei et al.](https://arxiv.org/html/2411.04368)).
- **Calibración en modelos de razonamiento.**
  - En 3 modelos y 17 tareas, la autoconsistencia «lags behind verbalized confidence under moderate sampling». Un
    híbrido de las dos señales con 2 muestras sube el AUROC hasta +12 de media y supera a cada señal sola, aunque se
    escale a presupuestos mucho mayores ([Del et al., 2026](https://arxiv.org/abs/2603.19118)).
  - BASC trata el acuerdo entre dos respuestas como una observación de Bernoulli y necesita «as few as two
    responses» por consulta de calibración. Mejora la calibración en 9 modelos de razonamiento, pero su garantía es
    respecto a la autoconsistencia latente, no a la corrección ([Zollo et al., 2026](https://arxiv.org/abs/2604.19444)).
  - En cambio, la calibración semántica por muestreo que muestran los modelos base se rompe con el ajuste por RL y
    con la cadena de razonamiento ([Nakkiran et al.](https://arxiv.org/abs/2511.04869)).
- **Coste:** ×N llamadas completas, con su razonamiento. DeepConf filtra trazas con señales internas de confianza y
  recorta hasta un 84,7 % de tokens frente al voto en paralelo completo, probado en gpt-oss y Qwen3
  ([Fu et al.](https://arxiv.org/abs/2508.15260)).
- **Fallos conocidos:** el mismo modelo con el mismo prompt puede equivocarse por unanimidad, porque sus errores están
  correlacionados (*razonamiento propio*, coherente con que la garantía de BASC no sea de corrección). Además, con N
  pequeño la tasa de acuerdo solo puede tomar unos pocos valores.

### 1.3 Logprobs de los tokens de la respuesta

- **Qué es.** La probabilidad del token «real» o «no aplica» tras la respuesta. Es lo que ya hace Clef, un modelo de
  decisión.
- **Calibración.** No hemos leído ningún estudio de calibración de logprobs tras razonar (o1/o3, R1, gpt-oss). Que la
  cadena de razonamiento rompa la calibración semántica por muestreo ([Nakkiran et al.](https://arxiv.org/abs/2511.04869))
  hace sospechar lo mismo de los logprobs (*razonamiento propio*). En cascadas, la incertidumbre por secuencia tiene
  sesgo de longitud y funcionan mejor reglas aprendidas token a token ([Gupta et al.](https://arxiv.org/abs/2404.10136)).
- **Coste:** ×1. **Disponibilidad:** es el problema principal (§3). OpenAI dice que GPT-6 Astra no soporta `logprobs`
  ([changelog, 3-sep-2026](https://developers.openai.com/api/docs/changelog)).

### 1.4 Autoevaluación al estilo P(True)

- **Qué es.** El modelo propone una respuesta y después estima la probabilidad de que sea correcta. Funciona mejor si
  antes ve varias de sus propias muestras ([Kadavath et al.](https://arxiv.org/abs/2207.05221)).
- **Calibración.** Los modelos grandes calibran bien en opción múltiple o verdadero/falso con el formato adecuado. En
  tareas nuevas, P(IK) calibra peor (misma fuente).
- **Coste:** ×2 (generar y evaluar), y ×(N+1) si la evaluación ve N muestras.
- **En nuestro caso** (*razonamiento propio*): la P(True) original, hasta donde sabemos (no verificado en lo leído),
  lee la probabilidad del token del propio modelo, que no tenemos. Una variante viable es pasar a **Clef** el hallazgo junto con el razonamiento del modelo generativo, preguntarle si la
  conclusión es correcta y usar su probabilidad. Nadie ha verificado que Clef siga calibrado con esa entrada aumentada.

### 1.5 Cascadas, aplazamiento y predicción selectiva

- **FrugalGPT:** consulta los modelos en orden y acepta una respuesta si su puntuación supera el umbral del paso. La
  puntuación sale de un regresor pequeño (DistilBERT) entrenado con «some labeled examples». Iguala a GPT-4 con
  hasta un 98 % menos de coste ([Chen et al.](https://arxiv.org/html/2305.05176)).
- **Trust or Escalate:** evaluación selectiva en cascada con acuerdo con humanos «provably guaranteed». Supera el 80 %
  de acuerdo cubriendo casi el 80 % de los casos ([Jung et al.](https://arxiv.org/abs/2407.18370)).
- **Learning to defer y predicción selectiva:** un clasificador más un «rejector» que decide cuándo pasar al experto
  humano ([Mozannar y Sontag, ICML 2020](https://arxiv.org/abs/2006.01862)); o fijar el riesgo deseado y rechazar lo
  necesario para cumplirlo, p. ej. 2 % de error top-5 en ImageNet con 99,9 % de probabilidad y casi 60 % de cobertura
  ([Geifman y El-Yaniv](https://arxiv.org/abs/1705.08500)).
- **Lectura** (*razonamiento propio*): nuestro sistema ya es una cascada, con Clef como primer paso y el humano como
  último; el modelo de razonamiento sería el paso intermedio. Las garantías formales piden un conjunto de calibración
  bastante mayor que el nuestro: con unas 30 filas se puede usar el marco, pero no su garantía.

## 2. Qué encaja con un umbral duro de «ningún error confiado» y cómo evaluarlo

### 2.1 Restricciones que impone la muestra (*razonamiento propio*, salvo cita)

1. **Solo se puede refutar.** Si el modelo resuelve n filas sin errores, la cota superior exacta al 95 % del error
   confiado es 1 − 0,05^(1/n): ≈ 26 % con n = 10 y ≈ 18 % con n = 15 (*cálculo propio*; la aproximación 3/n de la
   [regla del tres](https://en.wikipedia.org/wiki/Rule_of_three_(statistics)) solo es buena con n > 30). Un solo error
   confiado tumba el método; cero errores no prueba que sea seguro.
2. **No ajustar nada sobre las mismas filas.** Elegir N, el corte de confianza, el modelo o el brazo (A o B) mirando
   estas 30 filas es sobreajustar; cada candidato extra debilita la evidencia. Por eso: una regla **sin parámetros
   ajustables**, y un modelo y brazo principales fijados por escrito antes de ejecutar.
3. **La franja es difícil por construcción.** Son filas en las que Clef ya dudó. Las cifras de los papers vienen de
   benchmarks generales (TriviaQA, AIME, MMLU…) y no se trasladan: hay que esperar más sobreconfianza y menos acierto.
4. **Los modelos estudiados no son los nuestros.** La literatura citada usa R1, QwQ, Qwen3, o1/o3 y Claude 3.7. De la
   lista actual de Ollama Cloud, solo gpt-oss aparece en un paper leído ([DeepConf](https://arxiv.org/abs/2508.15260)),
   y ese paper no trata de calibración.

### 2.2 Recomendación: unanimidad de k = 5 con abstención explícita y filtro verbalizado

- **Prompt.** Tres salidas posibles: `real`, `no aplica` y `no estoy seguro`, más una confianza verbalizada en las
  diez categorías de Yoon et al. (la más alta, 0,9–1,0). La tercera salida explícita responde a que los modelos de razonamiento casi nunca dicen «no lo sé» si no
  se les da la opción ([Zeng et al.](https://arxiv.org/html/2504.06564v3)).
- **Regla.** Se resuelve solo si las 5 muestras dan la misma etiqueta, ninguna dice `no estoy seguro` y todas están en
  la categoría más alta de confianza. En cualquier otro caso, la fila sigue en **exige criterio**.
- **Por qué este diseño.** Combina las dos señales, lo que mejor funciona con pocas muestras
  ([Del et al.](https://arxiv.org/abs/2603.19118)), y la unanimidad no tiene un umbral que afinar. La verbalizada sola
  no basta, porque da más del 85 % en los errores ([Mei et al.](https://arxiv.org/abs/2506.18183)). Los logprobs no
  están disponibles de forma fiable.
- **Por qué k = 5** (*razonamiento propio*): 5 votos idénticos ya son una regla exigente y el coste cabe en el
  presupuesto (§3.3). Generar 5 muestras una sola vez permite calcular después la regla con k = 2, 3 o 4 tomando
  subconjuntos, sin pagar más. Eso sirve para ver la curva cobertura-error, no para elegir k con estas mismas filas.
- **Riesgo principal:** que las 5 muestras coincidan en un error. Mitigaciones (*razonamiento propio*): variar la
  semilla y la temperatura que permita el modelo, u opcionalmente exigir que también coincida un segundo modelo de otra
  familia. Esto último cuesta ×2, pero rompe parte de la correlación de errores.
- **Alternativa B** (*razonamiento propio*): una sola muestra del modelo de razonamiento cuyo razonamiento se pasa a
  Clef (P(True) externa, §1.4), con sus mismos umbrales de 0,80 y 0,20. Es más barata (×1 más una llamada a Clef) y
  reutiliza un modelo ya calibrado, pero esa calibración con entrada aumentada está sin verificar. Se puede medir en la
  misma ejecución como segundo brazo.

### 2.3 Protocolo de evaluación con ~30 filas

1. **Fijar por escrito, antes de ejecutar,** la regla, k = 5, el prompt, la temperatura y el modelo principal
   (propuesta: gpt-oss:120b, brazo A). Comprobar que las 5 trazas de razonamiento difieren de verdad: si salen
   idénticas, la nube no respeta la temperatura y k = 5 equivale a k = 1.
2. **Ejecutar solo las filas de la franja** (Clef entre 0,20 y 0,80), 5 muestras cada una; guardar etiqueta, confianza
   y tokens. **Repetir la ejecución completa una vez más**: una fila resuelta en una pasada y no en la otra es frágil.
3. **Reportar:** errores confiados (deben ser 0), cobertura (resueltas / filas de la franja), n de resueltas con su cota
   1 − 0,05^(1/n) y coste real por fila. Como diagnóstico, no para elegir parámetros: la curva cobertura-error de k = 2…5 por
   subconjuntos, y lo mismo para la alternativa B.
4. **Veredicto:** se acepta con 0 errores confiados en ambas pasadas y se rechaza con cualquiera. Con cobertura muy baja
   (0 o 1 filas resueltas), queda «sin evidencia».

## 3. Disponibilidad práctica y precios (leídos el 2026-12-12)

### 3.1 Ollama Cloud

- **Modelos con razonamiento.** La página de modelos cloud marca como `thinking` 19 de los 20 que muestra; Clef es
  `vision, decision`, 27B. Trunca la lista («20+») y no muestra gpt-oss ([búsqueda cloud](https://ollama.com/search?c=cloud)),
  que sí está en la tabla de precios, así que usamos esa tabla como lista.
- **Precios por millón de tokens** ([ollama.com/pricing](https://ollama.com/pricing)):

| Modelo | Entrada | Salida |
|---|---|---|
| clef | 0,24 $ | – (solo hay precio de entrada) |
| gpt-oss:20b | 0,07 $ | 0,30 $ |
| gpt-oss:120b | 0,15 $ | 0,60 $ |
| deepseek-v4.1-flash | 0,30 $ (0,15 $ fuera de pico) | 1,20 $ (0,60 $ fuera de pico) |
| glm-5.3-flash / minimax-m3.1-flash | 0,15 $ | 0,50 $ / 0,60 $ |
| mimo-v2.6-flash | 0,14 $ | 0,28 $ |
| deepseek-v4-pro / kimi-k3 | 1,32 $ / 3,00 $ | 3,96 $ / 15,00 $ |

  Hay plan de pago por uso sin suscripción; Pro (20 $/mes) incluye 60 $ de créditos. El horario fuera de pico (fuera de
  12:00–18:00 UTC entre semana) solo aplica a los dos modelos DeepSeek (misma fuente).
- **Logprobs: no documentados para cloud; hay que verificarlo con una llamada.** `/api/chat` documenta `logprobs` y
  `top_logprobs` para «output tokens», sin mencionar cloud ni tokens de razonamiento
  ([api/chat](https://docs.ollama.com/api/chat.md)). La página de compatibilidad con OpenAI los marca como no
  soportados en `/v1/chat/completions` ([openai-compatibility](https://docs.ollama.com/api/openai-compatibility)), y
  una nota de la v0.12.11 dice que funcionan en ambas APIs ([release](https://newreleases.io/project/github/ollama/ollama/release/v0.12.11-rc1)).
  Prueba: `POST https://ollama.com/api/chat` con `"logprobs": true` sobre gpt-oss:120b.
- **Otras restricciones.** «Cloud models currently do not support structured outputs»
  ([docs cloud](https://docs.ollama.com/cloud)): la etiqueta y la confianza se extraen del texto con un formato fijo y
  un parser tolerante. gpt-oss no puede desactivar el razonamiento (`"none"` pasa a `"low"`); el esfuerzo se controla
  con `think` o `reasoning_effort` (low, medium, high) ([thinking](https://docs.ollama.com/capabilities/thinking.md),
  [openai-compatibility](https://docs.ollama.com/api/openai-compatibility)). Ollama no dice si el precio en caché se
  aplica solo; no lo damos por hecho.

### 3.2 Comparación: Claude y OpenAI

- **Claude** ([precios](https://platform.claude.com/docs/en/about-claude/pricing)), por millón de tokens de entrada y
  de salida: Sonnet 5.5 y Sonnet 5, 2 $ y 10 $; Sonnet 4.6, 3 $ y 15 $; Haiku 5.5, 0,10 $ y 0,50 $ (prompts de hasta
  100k tokens); Haiku 4.5, 1 $ y 5 $. El Batch API descuenta un 50 %. Logprobs: no aparece `logprobs` entre los
  parámetros de la referencia de Messages que leímos, los primeros 100k caracteres
  ([Messages API](https://platform.claude.com/docs/en/api/messages)).
- **OpenAI** ([precios](https://developers.openai.com/api/docs/pricing)), por millón de tokens de entrada y de salida,
  tier estándar: gpt-6-luna, 0,10 $ y 0,50 $; gpt-5.6-luna, 0,20 $ y 1,20 $; gpt-5.4-nano, 0,20 $ y 1,25 $;
  gpt-5.4-mini, 0,75 $ y 4,50 $; gpt-6.1-terra, 1 $ y 5 $; gpt-6.2-sol, 2 $ y 10 $. La página no indica qué modelos
  baratos razonan. Los tokens de razonamiento «are billed as» salida
  ([guía de reasoning](https://developers.openai.com/api/docs/guides/reasoning)).
- **Logprobs en OpenAI.** La única fuente oficial es el changelog del 3-sep-2026: GPT-6 Astra no soporta
  `temperature`, `top_p` ni `logprobs` ([changelog](https://developers.openai.com/api/docs/changelog)). Según el foro
  de la comunidad (no oficial; solo resumen de búsqueda, hilos no leídos), los gpt-5.x solo los devuelven con
  esfuerzo `none` (sin razonar) y de forma irregular ([hilo 1](https://community.openai.com/t/gpt-5-2-logprobs-support-removed/1378114),
  [hilo 2](https://community.openai.com/t/gpt-5-removed-parameters-logprob-top-p-temperature/1345768)).

### 3.3 Coste estimado (*cálculo propio; los tamaños son supuestos*)

- **Fórmula:** coste por hallazgo = k × (tokens de entrada × precio de entrada + (razonamiento + respuesta) × precio
  de salida). El razonamiento se factura como salida.
- **Supuesto:** 3.000 tokens de entrada (hallazgo y contexto de código) y 1.500 de salida.

| Modelo | 1 muestra | k = 5 |
|---|---|---|
| gpt-oss:120b | 0,00045 + 0,0009 ≈ 0,0014 $ | ≈ 0,007 $ |
| deepseek-v4.1-flash | ≈ 0,0027 $ | ≈ 0,013 $ |
| Sonnet 5.5 | ≈ 0,021 $ | ≈ 0,105 $ (supera el presupuesto por PR) |

- Con gpt-oss:120b y k = 5 caben unos 7 hallazgos de franja por PR en 0,05 $, sin contar lo que ya gasta Clef. Hay que
  medir los tokens reales de salida, porque los modelos que razonan más largo disparan el coste.

## Fuentes (leídas el 2026-12-12)

- **Confianza verbalizada:** [Xiong et al.](https://arxiv.org/abs/2306.13063) ·
  [Yoon et al.](https://arxiv.org/html/2505.14489v2) ·
  [Zeng et al.](https://arxiv.org/html/2504.06564v3) · [Mei et al.](https://arxiv.org/abs/2506.18183) ·
  [Tian et al.](https://arxiv.org/abs/2305.14975) · [Wei et al., SimpleQA](https://arxiv.org/html/2411.04368)
- **Autoconsistencia, logprobs y P(True):** [Wang et al.](https://arxiv.org/abs/2203.11171) ·
  [Del et al.](https://arxiv.org/abs/2603.19118) · [Zollo et al.](https://arxiv.org/abs/2604.19444) ·
  [Nakkiran et al.](https://arxiv.org/abs/2511.04869) · [Fu et al., DeepConf](https://arxiv.org/abs/2508.15260) ·
  [Kadavath et al.](https://arxiv.org/abs/2207.05221)
- **Cascadas, aplazamiento y estadística:** [FrugalGPT](https://arxiv.org/html/2305.05176) · [Gupta et al.](https://arxiv.org/abs/2404.10136) ·
  [Trust or Escalate](https://arxiv.org/abs/2407.18370) · [Mozannar y Sontag](https://arxiv.org/abs/2006.01862) ·
  [Geifman y El-Yaniv](https://arxiv.org/abs/1705.08500) ·
  [Regla del tres](https://en.wikipedia.org/wiki/Rule_of_three_(statistics))
- **Ollama:** [precios](https://ollama.com/pricing) · [modelos cloud](https://ollama.com/search?c=cloud) ·
  [cloud](https://docs.ollama.com/cloud) · [api/chat](https://docs.ollama.com/api/chat.md) ·
  [compatibilidad OpenAI](https://docs.ollama.com/api/openai-compatibility) ·
  [thinking](https://docs.ollama.com/capabilities/thinking.md) ·
  [nota v0.12.11](https://newreleases.io/project/github/ollama/ollama/release/v0.12.11-rc1)
- **Anthropic:** [precios](https://platform.claude.com/docs/en/about-claude/pricing) ·
  [Messages API](https://platform.claude.com/docs/en/api/messages)
- **OpenAI:** [precios](https://developers.openai.com/api/docs/pricing) ·
  [reasoning](https://developers.openai.com/api/docs/guides/reasoning) ·
  [changelog](https://developers.openai.com/api/docs/changelog) · foro
  ([1](https://community.openai.com/t/gpt-5-2-logprobs-support-removed/1378114),
  [2](https://community.openai.com/t/gpt-5-removed-parameters-logprob-top-p-temperature/1345768))
