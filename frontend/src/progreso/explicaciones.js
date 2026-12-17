// RNF-004-03: cómo se calcula cada indicador, tal como lo define la spec 004 (sección 5).

export const EXPLICACIONES = {
  semana:
    'Sesiones terminadas con al menos una serie confirmada, contadas de lunes a domingo. Una sesión cuenta el día en que empezó.',
  meta: 'Una semana cumple si sus sesiones llegan a tu meta de hoy. La meta es opcional, de 1 a 14.',
  grupos:
    'Series confirmadas de esta semana, en el grupo que cada ejercicio tiene hoy en tu catálogo. Los grupos sin series aparecen con 0.',
  records:
    'Tu serie de mayor peso. Si empatan en peso, la de más reps; si siguen empatadas, la primera vez que la lograste. En peso corporal, la de más reps.',
  pesada: 'El mayor peso que levantaste en esa sesión. En peso corporal, las reps de tu mejor serie.',
  volumen: 'Suma de peso × reps de las series confirmadas en esa sesión. En peso corporal, la suma de reps.',
  // Spec 011 (RN-011-11): la evolución de un ejercicio por tiempo.
  tiempoMas: 'Tu mayor tiempo de cada sesión, en segundos.',
  tiempoMenos: 'Tu menor tiempo de cada sesión a esa distancia, en segundos. Cada distancia tiene su propia línea.',
  // Spec 009, sección 5: las cifras del tablero del Inicio (RNF-009-05).
  racha:
    'Semanas seguidas que cumplieron tu meta, contadas desde la semana pasada. Sin meta, cuenta cada semana con al menos una sesión. Esta semana suma cuando ya cumple y, mientras no, no rompe la racha.',
  sesionesDeLaSemana:
    'Sesiones terminadas esta semana, de lunes a domingo, frente a tu meta. Una sesión cuenta el día en que empezó.',
  volumenDeLaSemana:
    'Suma de peso × reps de las series confirmadas de esta semana. El peso corporal no suma. El porcentaje compara con la semana pasada hasta el mismo día.',
  seriesDeLaSemana: 'Series confirmadas esta semana, en sesiones terminadas.',
  fuerza:
    'Lo máximo que podrías levantar una vez, estimado con la fórmula de Epley: peso × (1 + reps ÷ 30). Cuenta tu mejor serie de cada sesión con peso y de 1 a 12 reps.',
}
