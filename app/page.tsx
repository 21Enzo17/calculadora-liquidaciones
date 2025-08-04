"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Calculator, FileText, Download, AlertTriangle } from "lucide-react"
import { calcularLiquidacion, formatearMoneda, exportarPDF, exportarExcel } from "@/lib/liquidacion-utils"

// Actualizar la interfaz FormData para incluir los nuevos campos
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

export default function CalculadoraLiquidacion() {
  // Actualizar el estado inicial del formulario
  const [formData, setFormData] = useState<FormData>({
    fechaIngreso: "",
    fechaEgreso: "",
    sueldoBruto: 0,
    diasTrabajadosMes: 0,
    diasEnfermedadPendientes: 0,
    salariosPendientes: 0,
    danoMoral: 0,
    honorariosLegales: 0,
    primerCuotaSacCobrada: false,
    segundaCuotaSacCobrada: false,
    conPreaviso: true,
    adeudados: [],
  })

  const [resultados, setResultados] = useState<ResultadoLiquidacion[]>([])
  const [totalGeneral, setTotalGeneral] = useState(0)
  const [mostrarResultados, setMostrarResultados] = useState(false)
  const [errores, setErrores] = useState<string[]>([])

  // Agregar estado para el nuevo adeudado
  const [nuevoAdeudado, setNuevoAdeudado] = useState({ concepto: "", valor: 0 })

  const handleInputChange = (field: keyof FormData, value: string | number | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  // Función para formatear números mientras se escribe
  const formatearNumeroEnVivo = (numero: number): string => {
    if (numero === 0) return ""
    return new Intl.NumberFormat("es-AR").format(numero)
  }

  // Función para agregar adeudado
  const agregarAdeudado = () => {
    if (nuevoAdeudado.concepto.trim() && nuevoAdeudado.valor > 0) {
      setFormData((prev) => ({
        ...prev,
        adeudados: [...prev.adeudados, { ...nuevoAdeudado }],
      }))
      setNuevoAdeudado({ concepto: "", valor: 0 })
    }
  }

  // Función para eliminar adeudado
  const eliminarAdeudado = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      adeudados: prev.adeudados.filter((_, i) => i !== index),
    }))
  }

  const validarFormulario = (): string[] => {
    const errores: string[] = []

    if (!formData.fechaIngreso) errores.push("La fecha de ingreso es obligatoria")
    if (!formData.fechaEgreso) errores.push("La fecha de egreso es obligatoria")
    if (formData.sueldoBruto <= 0) errores.push("El sueldo bruto debe ser mayor a 0")

    if (formData.fechaIngreso && formData.fechaEgreso) {
      const fechaIng = new Date(formData.fechaIngreso)
      const fechaEgr = new Date(formData.fechaEgreso)
      if (fechaEgr <= fechaIng) {
        errores.push("La fecha de egreso debe ser posterior a la fecha de ingreso")
      }
    }

    return errores
  }

  const calcular = () => {
    const erroresValidacion = validarFormulario()
    if (erroresValidacion.length > 0) {
      setErrores(erroresValidacion)
      setMostrarResultados(false)
      return
    }

    setErrores([])
    const resultado = calcularLiquidacion(formData)
    setResultados(resultado.conceptos)
    setTotalGeneral(resultado.total)
    setMostrarResultados(true)
  }

  const handleExportarPDF = () => {
    if (resultados.length === 0) return
    exportarPDF(resultados, totalGeneral, formData)
  }

  const handleExportarExcel = () => {
    if (resultados.length === 0) return
    exportarExcel(resultados, totalGeneral, formData)
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Calculadora de Liquidación Laboral</h1>
          <p className="text-gray-600">Argentina - Actualizada al 31 de julio de 2025</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Formulario */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Datos del Empleado
              </CardTitle>
              <CardDescription>Complete los datos para calcular la liquidación laboral</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Fechas */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fechaIngreso">Fecha de Ingreso *</Label>
                  <Input
                    id="fechaIngreso"
                    type="date"
                    value={formData.fechaIngreso}
                    onChange={(e) => handleInputChange("fechaIngreso", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fechaEgreso">Fecha de Egreso *</Label>
                  <Input
                    id="fechaEgreso"
                    type="date"
                    value={formData.fechaEgreso}
                    onChange={(e) => handleInputChange("fechaEgreso", e.target.value)}
                  />
                </div>
              </div>

              {/* Sueldo */}
              <div className="space-y-2">
                <Label htmlFor="sueldoBruto" className="flex justify-between">
                  Sueldo Bruto Mensual * (ARS)
                  {formData.sueldoBruto > 0 && (
                    <span className="text-sm text-gray-500 font-mono">
                      ${formatearNumeroEnVivo(formData.sueldoBruto)}
                    </span>
                  )}
                </Label>
                <Input
                  id="sueldoBruto"
                  type="number"
                  placeholder="Ej: 500000"
                  value={formData.sueldoBruto || ""}
                  onChange={(e) => handleInputChange("sueldoBruto", Number.parseFloat(e.target.value) || 0)}
                />
              </div>

              {/* Configuración de liquidación */}
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Configuración de Liquidación</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <input
                      id="conPreaviso"
                      type="checkbox"
                      checked={formData.conPreaviso}
                      onChange={(e) => handleInputChange("conPreaviso", e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    <Label htmlFor="conPreaviso">Despido sin preaviso</Label>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Cuotas de SAC ya cobradas:</Label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <input
                        id="primerCuota"
                        type="checkbox"
                        checked={formData.primerCuotaSacCobrada}
                        onChange={(e) => handleInputChange("primerCuotaSacCobrada", e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor="primerCuota" className="text-sm">
                        1ra cuota (Junio)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        id="segundaCuota"
                        type="checkbox"
                        checked={formData.segundaCuotaSacCobrada}
                        onChange={(e) => handleInputChange("segundaCuotaSacCobrada", e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor="segundaCuota" className="text-sm">
                        2da cuota (Diciembre)
                      </Label>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Campos opcionales */}
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Datos Adicionales (Opcionales)</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="diasTrabajados">Días Trabajados del Mes</Label>
                    <Input
                      id="diasTrabajados"
                      type="number"
                      placeholder="0"
                      value={formData.diasTrabajadosMes || ""}
                      onChange={(e) => handleInputChange("diasTrabajadosMes", Number.parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>

                {/* Conceptos adeudados */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Conceptos Adeudados</Label>

                  {/* Lista de adeudados existentes */}
                  {formData.adeudados.length > 0 && (
                    <div className="space-y-2">
                      {formData.adeudados.map((adeudado, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-md">
                          <div>
                            <span className="font-medium">{adeudado.concepto}</span>
                            <span className="text-sm text-gray-500 ml-2">${formatearNumeroEnVivo(adeudado.valor)}</span>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => eliminarAdeudado(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Eliminar
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Formulario para agregar nuevo adeudado */}
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      placeholder="Concepto (ej: Horas extras)"
                      value={nuevoAdeudado.concepto}
                      onChange={(e) => setNuevoAdeudado((prev) => ({ ...prev, concepto: e.target.value }))}
                    />
                    <Input
                      type="number"
                      placeholder="Monto"
                      value={nuevoAdeudado.valor || ""}
                      onChange={(e) =>
                        setNuevoAdeudado((prev) => ({ ...prev, valor: Number.parseFloat(e.target.value) || 0 }))
                      }
                    />
                    <Button
                      type="button"
                      onClick={agregarAdeudado}
                      variant="outline"
                      disabled={!nuevoAdeudado.concepto.trim() || nuevoAdeudado.valor <= 0}
                    >
                      Agregar
                    </Button>
                  </div>
                </div>


              </div>

              {/* Errores */}
              {errores.length > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <ul className="list-disc list-inside">
                      {errores.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              <Button onClick={calcular} className="w-full" size="lg">
                <Calculator className="mr-2 h-4 w-4" />
                Calcular Liquidación
              </Button>
            </CardContent>
          </Card>

          {/* Resultados */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Resultado de la Liquidación
              </CardTitle>
              <CardDescription>Detalle de conceptos y montos calculados</CardDescription>
            </CardHeader>
            <CardContent>
              {!mostrarResultados ? (
                <div className="text-center py-12 text-gray-500">
                  <Calculator className="mx-auto h-12 w-12 mb-4 opacity-50" />
                  <p>Complete el formulario y haga clic en "Calcular" para ver los resultados</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Tabla de resultados */}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2 font-semibold">Concepto</th>
                          <th className="text-left py-2 font-semibold text-sm">Cálculo</th>
                          <th className="text-right py-2 font-semibold">Monto</th>
                        </tr>
                      </thead>
                      <tbody>
                        {/* Mostrar primero el concepto de Integración del Mes de Despido si existe */}
                        {(() => {
                          // Buscar el concepto (case-insensitive, incluye variantes)
                          const integracion = resultados.find(
                            (item) =>
                              item.concepto.toLowerCase().includes("integración") &&
                              item.concepto.toLowerCase().includes("mes")
                          )
                          const otros = resultados.filter(
                            (item) =>
                              !(
                                item.concepto.toLowerCase().includes("integración") &&
                                item.concepto.toLowerCase().includes("mes")
                              )
                          )
                          return [
                            integracion && (
                              <tr key={"integracion-mes-despido"} className="border-b border-gray-100">
                                <td className="py-3">
                                  <div className="font-medium">{integracion.concepto}</div>
                                </td>
                                <td className="py-3">
                                  <div className="text-sm text-gray-600">{integracion.descripcion}</div>
                                </td>
                                <td className="text-right py-3 font-mono">{formatearMoneda(integracion.monto)}</td>
                              </tr>
                            ),
                            ...otros.map((item, index) => (
                              <tr key={index} className="border-b border-gray-100">
                                <td className="py-3">
                                  <div className="font-medium">{item.concepto}</div>
                                </td>
                                <td className="py-3">
                                  <div className="text-sm text-gray-600">{item.descripcion}</div>
                                </td>
                                <td className="text-right py-3 font-mono">{formatearMoneda(item.monto)}</td>
                              </tr>
                            )),
                          ]
                        })()}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-gray-300">
                          <td className="py-4 font-bold text-lg" colSpan={2}>
                            TOTAL GENERAL
                          </td>
                          <td className="text-right py-4 font-bold text-lg font-mono text-green-600">
                            {formatearMoneda(totalGeneral)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Botones de exportación */}
                  <div className="flex gap-3 pt-4">
                    <Button onClick={handleExportarPDF} variant="outline" className="flex-1 bg-transparent">
                      <FileText className="mr-2 h-4 w-4" />
                      Exportar PDF
                    </Button>
                    <Button onClick={handleExportarExcel} variant="outline" className="flex-1 bg-transparent">
                      <Download className="mr-2 h-4 w-4" />
                      Exportar Excel
                    </Button>
                  </div>

                  {/* Advertencia legal */}
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Importante:</strong> Este cálculo es una estimación orientativa y no reemplaza el
                      asesoramiento legal profesional. Consulte con un abogado laboralista para casos específicos.
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
