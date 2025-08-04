interface FormData {
  fechaIngreso: string
  fechaEgreso: string
  sueldoBruto: number
  diasTrabajadosMes: number
  diasEnfermedadPendientes: number
  salariosPendientes: number
  danoMoral: number
  honorariosLegales: number
  primerCuotaSacCobrada: boolean
  segundaCuotaSacCobrada: boolean
  conPreaviso: boolean
  adeudados: Array<{ concepto: string; valor: number }>
}

interface ResultadoLiquidacion {
  concepto: string
  monto: number
  descripcion: string
}

interface CalculoCompleto {
  conceptos: ResultadoLiquidacion[]
  total: number
}

/**
 * Calcula la antigüedad exacta entre dos fechas.
 */
export function calcularAntiguedad(fechaIngreso: string, fechaEgreso: string) {
  const inicio = new Date(fechaIngreso)
  const fin = new Date(fechaEgreso)

  if (isNaN(inicio.valueOf()) || isNaN(fin.valueOf())) {
    throw new Error("Fechas inválidas")
  }
  if (inicio > fin) {
    throw new Error("La fecha de ingreso no puede ser posterior a la fecha de egreso")
  }

  let años = fin.getFullYear() - inicio.getFullYear()
  let meses = fin.getMonth() - inicio.getMonth()
  let dias = fin.getDate() - inicio.getDate()

  if (dias < 0) {
    meses--
    // Usar el último día del mes anterior al de egreso
    const mesAnterior = fin.getMonth() === 0 ? 11 : fin.getMonth() - 1
    const anioAnterior = fin.getMonth() === 0 ? fin.getFullYear() - 1 : fin.getFullYear()
    const ultimoDiaMesAnterior = new Date(anioAnterior, mesAnterior + 1, 0).getDate()
    dias += ultimoDiaMesAnterior
  }

  if (meses < 0) {
    años--
    meses += 12
  }

  return { años, meses, dias }
}

/**
 * Devuelve días de vacaciones anuales según Ley 20.744 y años de servicio.
 */
export function calcularDiasVacaciones(años: number): number {
  if (años < 5) return 14
  if (años < 10) return 21
  if (años < 20) return 28
  return 35
}

export function calcularVacacionesProporcionales(
  fechaIngreso: string,
  fechaEgreso: string,
  sueldoBruto: number,
): { dias: number; monto: number; detalle: string } {
  // Antigüedad exacta
  const antiguedad = calcularAntiguedad(fechaIngreso, fechaEgreso)
  // Años cumplidos a la fecha de egreso
  const añosCumplidos = antiguedad.meses > 0 || antiguedad.dias > 0 ? antiguedad.años : antiguedad.años
  const diasVacacionesAnuales = calcularDiasVacaciones(añosCumplidos)

  // Determinar último aniversario antes del egreso
  const fechaIngresoDate = new Date(fechaIngreso)
  const fechaEgresoDate = new Date(fechaEgreso)

  // Si el aniversario del año de egreso es posterior al egreso, usar el del año anterior
  let añoUltimoAniversario = fechaEgresoDate.getFullYear()
  let aniversario = new Date(añoUltimoAniversario, fechaIngresoDate.getMonth(), fechaIngresoDate.getDate())
  if (aniversario > fechaEgresoDate) {
    añoUltimoAniversario--
    // Ajustar aniversario para meses cortos (por ejemplo ingreso 31/01, aniversario en febrero)
    const diasDelMes = new Date(añoUltimoAniversario, fechaIngresoDate.getMonth() + 1, 0).getDate()
    const dia = Math.min(fechaIngresoDate.getDate(), diasDelMes)
    aniversario = new Date(añoUltimoAniversario, fechaIngresoDate.getMonth(), dia)
  }

  // Días trabajados desde último aniversario hasta el egreso (incluyendo ambos extremos)
  const msPorDia = 24 * 60 * 60 * 1000
  const diasTrabajados = Math.floor((fechaEgresoDate.getTime() - aniversario.getTime()) / msPorDia) + 1

  // Vacaciones proporcionales (redondeo SIEMPRE hacia arriba)
  const diasProporcionales = Math.ceil((diasVacacionesAnuales * diasTrabajados) / 365)
  // Monto proporcional según ley (sueldo/25)
  const montoVacaciones = (sueldoBruto / 25) * diasProporcionales

  const detalle = `${diasProporcionales} días (${diasTrabajados} días trabajados desde el último aniversario de ${diasVacacionesAnuales} anuales)`

  return {
    dias: diasProporcionales,
    monto: Math.round(montoVacaciones * 100) / 100, // Redondeo a 2 decimales
    detalle,
  }
}

/**
 * Calcula el SAC proporcional por liquidación final según la ley argentina.
 * Corrige el cálculo de días para evitar errores de zona horaria, seteando las horas en 0.
 */
export function calcularSacProporcional(
  fechaIngreso: string,
  fechaEgreso: string,
  mejorSueldoBruto: number,
  primerCuotaCobrada: boolean,
  segundaCuotaCobrada: boolean,
  conPreaviso: boolean,
): { monto: number; descripcion: string } {
  // Parseo seguro de fechas en formato YYYY-MM-DD (siempre local, sin zona horaria)
  function parseFechaLocal(fecha: string): Date {
    const [anio, mes, dia] = fecha.split("-").map(Number)
    return new Date(anio, mes - 1, dia)
  }
  const fechaEgresoDate = parseFechaLocal(fechaEgreso)
  const fechaIngresoDate = parseFechaLocal(fechaIngreso)
  const año = fechaEgresoDate.getFullYear()

  let montoTotal = 0
  const descripcionParts: string[] = []

  // Convierte una fecha a local puro (sin desfase de zona horaria)
  function soloFecha(date: Date) {
    return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  }

  // Devuelve la cantidad de días calendario entre dos fechas (inclusive), robusto a zonas horarias
  function contarDiasInclusive(inicio: Date, fin: Date): number {
    const start = Date.UTC(inicio.getFullYear(), inicio.getMonth(), inicio.getDate())
    const end = Date.UTC(fin.getFullYear(), fin.getMonth(), fin.getDate())
    return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1
  }

  // 1. Primer semestre (enero a junio)
  const inicioPrimerSem = soloFecha(new Date(año, 0, 1))
  const finPrimerSem = soloFecha(new Date(año, 5, 30))
  // 2. Segundo semestre (julio a diciembre)
  const inicioSegundoSem = soloFecha(new Date(año, 6, 1))
  const finSegundoSem = soloFecha(new Date(año, 11, 31))

  // Días trabajados en primer semestre (si corresponde)
  let diasPrimerSem = 0
  if (!primerCuotaCobrada) {
    const inicioCalc = soloFecha(fechaIngresoDate) > inicioPrimerSem ? soloFecha(fechaIngresoDate) : inicioPrimerSem
    const finCalc = soloFecha(fechaEgresoDate) < finPrimerSem ? soloFecha(fechaEgresoDate) : finPrimerSem
    if (finCalc >= inicioCalc) {
      diasPrimerSem = contarDiasInclusive(inicioCalc, finCalc)
      if (diasPrimerSem > 0) {
        const sacProporcionalPrimerSem = (mejorSueldoBruto * diasPrimerSem) / 360
        montoTotal += sacProporcionalPrimerSem
        descripcionParts.push(`SAC proporcional primer semestre: ${diasPrimerSem} días`)
      }
    }
  }

  // Días trabajados en segundo semestre (si corresponde)
  let diasSegundoSem = 0
  if (!segundaCuotaCobrada && soloFecha(fechaEgresoDate) >= inicioSegundoSem) {
    const inicioCalc = soloFecha(fechaIngresoDate) > inicioSegundoSem ? soloFecha(fechaIngresoDate) : inicioSegundoSem
    const finCalc = soloFecha(fechaEgresoDate) < finSegundoSem ? soloFecha(fechaEgresoDate) : finSegundoSem
    if (finCalc >= inicioCalc) {
      diasSegundoSem = contarDiasInclusive(inicioCalc, finCalc)
      if (diasSegundoSem > 0) {
        const sacProporcionalSegundoSem = (mejorSueldoBruto * diasSegundoSem) / 360
        montoTotal += sacProporcionalSegundoSem
        descripcionParts.push(`SAC proporcional segundo semestre: ${diasSegundoSem} días`)
      }
    }
  }

  // SAC adicional por falta de preaviso
  if (!conPreaviso) {
    const sacAdicional = mejorSueldoBruto / 12
    montoTotal += sacAdicional
    descripcionParts.push("SAC adicional por falta de preaviso")
  }

  // Si no corresponde ninguna cuota
  if (descripcionParts.length === 0) {
    descripcionParts.push("Ya cobradas todas las cuotas o no corresponde SAC proporcional")
  }

  return {
    monto: Math.round(montoTotal * 100) / 100,
    descripcion: descripcionParts.join(" + "),
  }
}

// Función principal de cálculo
export function calcularLiquidacion(formData: FormData): CalculoCompleto {
  const conceptos: ResultadoLiquidacion[] = []
  const antiguedad = calcularAntiguedad(formData.fechaIngreso, formData.fechaEgreso)
  const añosCompletos = antiguedad.años + (antiguedad.meses > 3 ? 1 : 0)

  // 1. Indemnización por antigüedad
  const indemnizacionAntiguedad = formData.sueldoBruto * añosCompletos
  if (indemnizacionAntiguedad > 0) {
    conceptos.push({
      concepto: "Indemnización por Antigüedad",
      monto: indemnizacionAntiguedad,
      descripcion: `${añosCompletos} año(s) × $${formatearNumero(formData.sueldoBruto)}`,
    })
  }

  // 2. Sustitución de preaviso (solo si es con preaviso)
  if (formData.conPreaviso) {
    const mesesPreaviso = antiguedad.años >= 5 ? 2 : 1
    const preaviso = formData.sueldoBruto * mesesPreaviso
    conceptos.push({
      concepto: "Sustitución de Preaviso",
      monto: preaviso,
      descripcion: `${mesesPreaviso} mes(es) de sueldo`,
    })

    // 3. SAC sobre preaviso
    const sacPreaviso = preaviso / 12
    conceptos.push({
      concepto: "SAC sobre Preaviso",
      monto: sacPreaviso,
      descripcion: "Aguinaldo proporcional sobre preaviso",
    })
  }

  // 4. Días trabajados en el mes de despido
  let diasTrabajados = 0
  let integracionMes = 0
  let sacIntegracion = 0

  if (formData.diasTrabajadosMes > 0) {
    diasTrabajados = (formData.sueldoBruto / 30) * formData.diasTrabajadosMes
    conceptos.push({
      concepto: "Días Trabajados del Mes",
      monto: diasTrabajados,
      descripcion: `${formData.diasTrabajadosMes} días trabajados`,
    })

    // 5. Integración del mes de despido (solo si es con preaviso)
    if (formData.conPreaviso) {
      const diasIntegracion = 30 - formData.diasTrabajadosMes
      integracionMes = (formData.sueldoBruto / 30) * diasIntegracion
    conceptos.push({
      concepto: "Integración del Mes de Despido",
      monto: integracionMes,
      descripcion: `Integración del mes de despido: ${diasIntegracion} días`,
    })

      // 6. SAC sobre integración
      sacIntegracion = integracionMes / 12
      conceptos.push({
        concepto: "SAC sobre Integración",
        monto: sacIntegracion,
        descripcion: "Aguinaldo sobre integración del mes",
      })
    }
  }

  // 7. SAC proporcional anual (calculado según período y cuotas cobradas)
  const sacProporcional = calcularSacProporcional(
    formData.fechaIngreso,
    formData.fechaEgreso,
    formData.sueldoBruto,
    formData.primerCuotaSacCobrada,
    formData.segundaCuotaSacCobrada,
    formData.conPreaviso,
  )

  if (sacProporcional.monto > 0) {
    conceptos.push({
      concepto: "SAC Proporcional",
      monto: sacProporcional.monto,
      descripcion: sacProporcional.descripcion,
    })
  }

  // 8. Vacaciones no gozadas
  const vacaciones = calcularVacacionesProporcionales(formData.fechaIngreso, formData.fechaEgreso, formData.sueldoBruto)
  conceptos.push({
    concepto: "Vacaciones No Gozadas",
    monto: vacaciones.monto,
    descripcion: vacaciones.detalle,
  })

  // 9. SAC sobre vacaciones
  const sacVacaciones = vacaciones.monto / 12
  conceptos.push({
    concepto: "SAC sobre Vacaciones",
    monto: sacVacaciones,
    descripcion: "Aguinaldo sobre vacaciones no gozadas",
  })

  // 10. Conceptos opcionales
  if (formData.diasEnfermedadPendientes > 0) {
    const enfermedadPendiente = (formData.sueldoBruto / 30) * formData.diasEnfermedadPendientes
    conceptos.push({
      concepto: "Días de Enfermedad Pendientes",
      monto: enfermedadPendiente,
      descripcion: `${formData.diasEnfermedadPendientes} días pendientes`,
    })
  }

  // Conceptos adeudados individuales
  formData.adeudados.forEach((adeudado) => {
    conceptos.push({
      concepto: adeudado.concepto,
      monto: adeudado.valor,
      descripcion: "Concepto adeudado",
    })
  })

  // Salarios adeudados (campo legacy)
  if (formData.salariosPendientes > 0) {
    conceptos.push({
      concepto: "Salarios Adeudados",
      monto: formData.salariosPendientes,
      descripcion: "Salarios pendientes de pago",
    })
  }

  if (formData.danoMoral > 0) {
    conceptos.push({
      concepto: "Daño Moral",
      monto: formData.danoMoral,
      descripcion: "Indemnización por daño moral",
    })
  }

  if (formData.honorariosLegales > 0) {
    conceptos.push({
      concepto: "Honorarios Legales",
      monto: formData.honorariosLegales,
      descripcion: "Honorarios profesionales",
    })
  }

  // Redondear todos los montos a 2 decimales
  conceptos.forEach((concepto) => {
    concepto.monto = Math.round(concepto.monto * 100) / 100
  })

  const total = conceptos.reduce((sum, item) => sum + item.monto, 0)

  return {
    conceptos,
    total: Math.round(total * 100) / 100,
  }
}

// Formatear moneda argentina
export function formatearMoneda(monto: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(monto)
}

// Formatear número sin símbolo de moneda
export function formatearNumero(numero: number): string {
  return new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero)
}

// Exportar a PDF usando jsPDF
// Asegúrate de instalar estas dependencias:
// pnpm add jspdf jspdf-autotable xlsx
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
export function exportarPDF(resultados: ResultadoLiquidacion[], total: number, formData: FormData) {
  const doc = new jsPDF()
  doc.setFontSize(16)
  doc.text("LIQUIDACIÓN LABORAL", 14, 18)
  doc.setFontSize(10)
  doc.text(`Fecha de Ingreso: ${formData.fechaIngreso || "-"}`, 14, 28)
  doc.text(`Fecha de Egreso: ${formData.fechaEgreso || "-"}`, 14, 34)
  doc.text(`Sueldo Bruto: ${formatearMoneda(formData.sueldoBruto)}`, 14, 40)
  doc.text("", 14, 46)
  autoTable(doc, {
    startY: 50,
    head: [["Concepto", "Monto", "Descripción"]],
    body: resultados.map((item) => [item.concepto, formatearMoneda(item.monto), item.descripcion]),
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [22, 160, 133] },
    columnStyles: { 1: { halign: 'right' } },
  })
  doc.setFontSize(12)
  doc.text(`TOTAL GENERAL: ${formatearMoneda(total)}`, 14, doc.lastAutoTable.finalY + 10)
  doc.setFontSize(8)
  doc.text("* Este cálculo es una estimación orientativa y no reemplaza el asesoramiento legal.", 14, doc.lastAutoTable.finalY + 18)
  doc.save(`liquidacion_laboral_${new Date().toISOString().split("T")[0]}.pdf`)
}

// Exportar a Excel usando SheetJS (xlsx)
import * as XLSX from "xlsx"
export function exportarExcel(resultados: ResultadoLiquidacion[], total: number, formData: FormData) {
  const wsData = [
    ["Concepto", "Monto", "Descripción"],
    ...resultados.map((item) => [item.concepto, item.monto, item.descripcion]),
    ["TOTAL GENERAL", total, ""]
  ]
  const ws = XLSX.utils.aoa_to_sheet(wsData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Liquidación")
  XLSX.writeFile(wb, `liquidacion_laboral_${new Date().toISOString().split("T")[0]}.xlsx`)
}
