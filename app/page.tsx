"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Upload, FileText, Download, CheckCircle, Copy, Settings } from "lucide-react"
import { JsonViewer } from "@/components/json-viewer"
import { JsonEditor } from "@/components/json-editor"
import { ValidationManager, type ValidationError } from "@/components/validation-manager"
import { useToast } from "@/hooks/use-toast"

interface JsonData {
  area_header?: Record<string, any> // Phần header chứa các trường đơn, chỉ hiển thị
  area_detail?: Record<string, any> // Phần detail có thể chứa nested data, hiển thị dưới dạng bảng
  [key: string]: any // Các trường khác nếu có
}

export default function JsonValidationApp() {
  const [jsonData, setJsonData] = useState<JsonData | null>(null) // Dữ liệu JSON đã parse
  const [error, setError] = useState<string>("") // Thông báo lỗi khi upload/parse JSON
  const [fileName, setFileName] = useState<string>("") // Tên file đã upload
  const [exportFormat, setExportFormat] = useState<"pretty" | "minified">("pretty") // Định dạng xuất JSON
  const [exportFileName, setExportFileName] = useState<string>("") // Tên file khi xuất
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]) // Danh sách lỗi validation
  const [showValidation, setShowValidation] = useState<boolean>(false) // Hiển thị/ẩn panel validation
  const [resetTrigger, setResetTrigger] = useState<number>(0) // Trigger để reset validation khi upload file mới
  const { toast } = useToast() // Hook để hiển thị thông báo toast

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Kiểm tra định dạng file
    if (file.type !== "application/json") {
      setError("Vui lòng chọn file JSON hợp lệ")
      return
    }

    setFileName(file.name)
    const reader = new FileReader()

    // Đọc và parse nội dung file JSON
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        const parsed = JSON.parse(content)
        setJsonData(parsed)
        setError("")
        setValidationErrors([])
        setShowValidation(false)
        setResetTrigger((prev) => prev + 1)
      } catch (err) {
        setError("File JSON không hợp lệ. Vui lòng kiểm tra cú pháp.")
        setJsonData(null)
      }
    }

    reader.readAsText(file)
  }

  const triggerFileInput = () => {
    const input = document.getElementById("file-input") as HTMLInputElement
    input?.click()
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    if (files.length > 0) {
      const file = files[0]
      if (file.type === "application/json") {
        // Simulate file input change để sử dụng lại logic handleFileUpload
        const input = document.getElementById("file-input") as HTMLInputElement
        const dt = new DataTransfer()
        dt.items.add(file)
        input.files = dt.files
        handleFileUpload({ target: { files: dt.files } } as any)
      } else {
        setError("Vui lòng chọn file JSON hợp lệ")
      }
    }
  }

  const exportJson = (format: "pretty" | "minified" = exportFormat) => {
    if (!jsonData) return

    // Format JSON theo lựa chọn (pretty có thụt lề, minified nén gọn)
    const dataStr = format === "pretty" ? JSON.stringify(jsonData, null, 2) : JSON.stringify(jsonData)

    // Tạo và download file
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url

    const finalFileName = exportFileName || fileName || "edited-data.json"
    link.download = finalFileName.endsWith(".json") ? finalFileName : `${finalFileName}.json`

    link.click()
    URL.revokeObjectURL(url)

    toast({
      title: "Xuất thành công!",
      description: `File ${link.download} đã được tải xuống.`,
    })
  }

  const copyToClipboard = async () => {
    if (!jsonData) return

    try {
      const dataStr = exportFormat === "pretty" ? JSON.stringify(jsonData, null, 2) : JSON.stringify(jsonData)

      await navigator.clipboard.writeText(dataStr)
      toast({
        title: "Đã sao chép!",
        description: "Dữ liệu JSON đã được sao chép vào clipboard.",
      })
    } catch (err) {
      toast({
        title: "Lỗi sao chép",
        description: "Không thể sao chép dữ liệu vào clipboard.",
        variant: "destructive",
      })
    }
  }

  const exportSection = (section: "area_header" | "area_detail" | "all") => {
    if (!jsonData) return

    let dataToExport: any
    let sectionFileName: string

    // Chọn dữ liệu cần xuất dựa trên section
    switch (section) {
      case "area_header":
        dataToExport = { area_header: jsonData.area_header }
        sectionFileName = `${exportFileName || fileName || "data"}_header.json`
        break
      case "area_detail":
        dataToExport = { area_detail: jsonData.area_detail }
        sectionFileName = `${exportFileName || fileName || "data"}_detail.json`
        break
      default:
        dataToExport = jsonData
        sectionFileName = exportFileName || fileName || "edited-data.json"
    }

    const dataStr = exportFormat === "pretty" ? JSON.stringify(dataToExport, null, 2) : JSON.stringify(dataToExport)

    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = sectionFileName.endsWith(".json") ? sectionFileName : `${sectionFileName}.json`
    link.click()
    URL.revokeObjectURL(url)

    toast({
      title: "Xuất thành công!",
      description: `Phần ${section} đã được xuất thành ${link.download}.`,
    })
  }

  const validateData = () => {
    setShowValidation(!showValidation)
  }

  const handleValidationResults = (errors: ValidationError[]) => {
    setValidationErrors(errors)
    if (errors.length > 0) {
      toast({
        title: "Phát hiện lỗi validation",
        description: `Có ${errors.length} lỗi cần được sửa.`,
        variant: "destructive",
      })
    } else {
      toast({
        title: "Validation thành công",
        description: "Tất cả dữ liệu đều hợp lệ!",
      })
    }
  }

  const handleValidationChange = (errors: ValidationError[]) => {
    setValidationErrors(errors)
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">JSON Validation App</h1>
          <p className="text-sm text-muted-foreground">
            Tải lên, chỉnh sửa và xuất file JSON với giao diện bảng trực quan
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Tải lên file JSON
            </CardTitle>
            <CardDescription>Chọn hoặc kéo thả file JSON để bắt đầu chỉnh sửa</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <div className="space-y-4">
                <div>
                  <Button variant="outline" className="mb-2 bg-transparent" onClick={triggerFileInput}>
                    Chọn file JSON
                  </Button>
                  {/* Input file ẩn để xử lý upload */}
                  <Input id="file-input" type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                </div>
                <p className="text-sm text-muted-foreground">hoặc kéo thả file vào đây</p>
              </div>
            </div>

            {/* Hiển thị thông báo lỗi nếu có */}
            {error && (
              <Alert variant="destructive" className="mt-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Hiển thị thông báo thành công khi upload */}
            {fileName && !error && (
              <Alert className="mt-4">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>Đã tải lên thành công: {fileName}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {jsonData && (
          <div className="space-y-6">
            {/* Thanh công cụ với các nút chức năng */}
            <div className="flex flex-wrap gap-4 justify-center">
              {/* Dialog xuất JSON với các tùy chọn */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <Download className="h-4 w-4" />
                    Xuất JSON
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Tùy chọn xuất JSON</DialogTitle>
                    <DialogDescription>Chọn định dạng và phần dữ liệu muốn xuất</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    {/* Input tên file xuất */}
                    <div className="space-y-2">
                      <Label htmlFor="export-filename">Tên file</Label>
                      <Input
                        id="export-filename"
                        value={exportFileName}
                        onChange={(e) => setExportFileName(e.target.value)}
                        placeholder={fileName || "edited-data"}
                      />
                    </div>

                    {/* Select định dạng xuất */}
                    <div className="space-y-2">
                      <Label>Định dạng</Label>
                      <Select
                        value={exportFormat}
                        onValueChange={(value: "pretty" | "minified") => setExportFormat(value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pretty">Pretty (có thụt lề)</SelectItem>
                          <SelectItem value="minified">Minified (nén gọn)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Các nút xuất */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button onClick={() => exportSection("all")} className="w-full">
                        Xuất tất cả
                      </Button>
                      <Button onClick={copyToClipboard} variant="outline" className="w-full bg-transparent">
                        <Copy className="h-4 w-4 mr-2" />
                        Sao chép
                      </Button>
                    </div>

                    {/* Nút xuất từng phần riêng biệt */}
                    {jsonData.area_header && (
                      <Button onClick={() => exportSection("area_header")} variant="outline" className="w-full">
                        Chỉ xuất Area Header
                      </Button>
                    )}

                    {jsonData.area_detail && (
                      <Button onClick={() => exportSection("area_detail")} variant="outline" className="w-full">
                        Chỉ xuất Area Detail
                      </Button>
                    )}
                  </div>
                </DialogContent>
              </Dialog>

              {/* Nút toggle validation panel */}
              <Button
                variant={showValidation ? "default" : "secondary"}
                onClick={validateData}
                className="flex items-center gap-2"
              >
                <Settings className="h-4 w-4" />
                {showValidation ? "Ẩn Validation" : "Hiện Validation"}
              </Button>

              {/* Nút sao chép JSON */}
              <Button variant="outline" onClick={copyToClipboard} className="flex items-center gap-2 bg-transparent">
                <Copy className="h-4 w-4" />
                Sao chép JSON
              </Button>
            </div>

            {/* Panel validation (hiển thị khi showValidation = true) */}
            {showValidation && (
              <ValidationManager
                data={jsonData}
                onValidationChange={handleValidationChange}
                onManualValidation={handleValidationResults}
                resetTrigger={resetTrigger}
              />
            )}

            {/* Hiển thị Area Header (chỉ đọc) */}
            {jsonData.area_header && <JsonViewer title="Area Header" data={jsonData.area_header} />}

            {/* Hiển thị Area Detail (có thể chỉnh sửa dưới dạng bảng) */}
            {jsonData.area_detail && (
              <JsonEditor
                title="Area Detail"
                data={jsonData.area_detail}
                onChange={(newData) => {
                  setJsonData((prev) => (prev ? { ...prev, area_detail: newData } : null))
                }}
              />
            )}

            {/* Hiển thị các phần khác ngoài area_header và area_detail */}
            {Object.entries(jsonData).map(([key, value]) => {
              if (key === "area_header" || key === "area_detail") return null
              return <JsonViewer key={key} title={key} data={value} />
            })}
          </div>
        )}
      </div>
    </div>
  )
}
