"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Trash2, Plus, Settings, AlertTriangle, CheckCircle2, XCircle } from "lucide-react"
import { Switch } from "@/components/ui/switch"

// Interface định nghĩa cấu trúc của một rule validation
export interface ValidationRule {
  id: string // ID duy nhất của rule
  field: string // Đường dẫn đến trường cần validate (vd: "area_detail.ds_hang.Tên hàng")
  type: "required" | "maxLength" | "minLength" | "pattern" | "numeric" | "email" // Loại validation
  value?: string | number // Giá trị tham số (vd: độ dài max, regex pattern)
  message: string // Thông báo lỗi tùy chỉnh
  enabled: boolean // Trạng thái bật/tắt rule
}

// Interface định nghĩa cấu trúc của một lỗi validation
export interface ValidationError {
  field: string // Trường bị lỗi
  message: string // Thông báo lỗi
  rule: ValidationRule // Rule gây ra lỗi
}

interface ValidationManagerProps {
  data: any // Dữ liệu JSON cần validate
  onValidationChange?: (errors: ValidationError[]) => void // Callback khi có thay đổi validation
}

export function ValidationManager({ data, onValidationChange }: ValidationManagerProps) {
  const [rules, setRules] = useState<ValidationRule[]>([]) // Danh sách các rule validation
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]) // Danh sách lỗi validation
  const [newRule, setNewRule] = useState<Partial<ValidationRule>>({
    // Form tạo rule mới
    field: "",
    type: "required",
    message: "",
    enabled: true,
  })

  // Lấy tất cả đường dẫn trường trong JSON (bao gồm nested)
  const getFieldPaths = (obj: any, prefix = ""): string[] => {
    const paths: string[] = []

    if (typeof obj === "object" && obj !== null) {
      Object.keys(obj).forEach((key) => {
        const currentPath = prefix ? `${prefix}.${key}` : key
        paths.push(currentPath)

        // Đệ quy cho nested objects (không bao gồm arrays)
        if (typeof obj[key] === "object" && obj[key] !== null && !Array.isArray(obj[key])) {
          paths.push(...getFieldPaths(obj[key], currentPath))
        }
      })
    }

    return paths
  }

  // Lấy giá trị từ JSON theo đường dẫn (vd: "area_detail.cong_doan")
  const getValueByPath = (obj: any, path: string): any => {
    return path.split(".").reduce((current, key) => current?.[key], obj)
  }

  // Validate một trường theo rule cụ thể
  const validateField = (rule: ValidationRule, value: any): ValidationError | null => {
    if (!rule.enabled) return null // Bỏ qua rule bị tắt

    switch (rule.type) {
      case "required":
        // Kiểm tra trường bắt buộc
        if (value === undefined || value === null || value === "") {
          return {
            field: rule.field,
            message: rule.message || `Trường ${rule.field} không được để trống`,
            rule,
          }
        }
        break

      case "maxLength":
        // Kiểm tra độ dài tối đa
        if (typeof value === "string" && rule.value && value.length > Number(rule.value)) {
          return {
            field: rule.field,
            message: rule.message || `Trường ${rule.field} không được vượt quá ${rule.value} ký tự`,
            rule,
          }
        }
        break

      case "minLength":
        // Kiểm tra độ dài tối thiểu
        if (typeof value === "string" && rule.value && value.length < Number(rule.value)) {
          return {
            field: rule.field,
            message: rule.message || `Trường ${rule.field} phải có ít nhất ${rule.value} ký tự`,
            rule,
          }
        }
        break

      case "pattern":
        // Kiểm tra regex pattern
        if (typeof value === "string" && rule.value) {
          try {
            const regex = new RegExp(rule.value as string)
            if (!regex.test(value)) {
              return {
                field: rule.field,
                message: rule.message || `Trường ${rule.field} không đúng định dạng`,
                rule,
              }
            }
          } catch (e) {
            return {
              field: rule.field,
              message: "Pattern không hợp lệ",
              rule,
            }
          }
        }
        break

      case "numeric":
        // Kiểm tra giá trị số
        if (value !== undefined && value !== null && value !== "" && isNaN(Number(value))) {
          return {
            field: rule.field,
            message: rule.message || `Trường ${rule.field} phải là số`,
            rule,
          }
        }
        break

      case "email":
        // Kiểm tra định dạng email
        if (typeof value === "string" && value !== "") {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
          if (!emailRegex.test(value)) {
            return {
              field: rule.field,
              message: rule.message || `Trường ${rule.field} phải là email hợp lệ`,
              rule,
            }
          }
        }
        break
    }

    return null
  }

  // Chạy validation cho tất cả rules
  const runValidation = () => {
    const errors: ValidationError[] = []

    rules.forEach((rule) => {
      const value = getValueByPath(data, rule.field)
      const error = validateField(rule, value)
      if (error) {
        errors.push(error)
      }
    })

    setValidationErrors(errors)
    onValidationChange?.(errors) // Thông báo cho component cha
    return errors
  }

  // Thêm rule mới vào danh sách
  const addRule = () => {
    if (!newRule.field || !newRule.type) return

    const rule: ValidationRule = {
      id: Date.now().toString(), // Tạo ID unique bằng timestamp
      field: newRule.field,
      type: newRule.type as ValidationRule["type"],
      value: newRule.value,
      message: newRule.message || "",
      enabled: newRule.enabled ?? true,
    }

    setRules([...rules, rule])
    // Reset form
    setNewRule({
      field: "",
      type: "required",
      message: "",
      enabled: true,
    })
  }

  // Xóa rule khỏi danh sách
  const removeRule = (id: string) => {
    setRules(rules.filter((rule) => rule.id !== id))
  }

  // Bật/tắt rule
  const toggleRule = (id: string) => {
    setRules(rules.map((rule) => (rule.id === id ? { ...rule, enabled: !rule.enabled } : rule)))
  }

  // Lấy danh sách tất cả đường dẫn trường có thể validate
  const fieldPaths = getFieldPaths(data)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Quản lý Validation
          </CardTitle>
          <div className="flex gap-2">
            {/* Nút chạy validation */}
            <Button onClick={runValidation} variant="secondary">
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Kiểm tra
            </Button>
            {/* Dialog thêm rule mới */}
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Thêm rule
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Thêm rule validation</DialogTitle>
                  <DialogDescription>Tạo rule mới để kiểm tra dữ liệu</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  {/* Select trường dữ liệu */}
                  <div className="space-y-2">
                    <Label>Trường dữ liệu</Label>
                    <Select value={newRule.field} onValueChange={(value) => setNewRule({ ...newRule, field: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn trường..." />
                      </SelectTrigger>
                      <SelectContent>
                        {fieldPaths.map((path) => (
                          <SelectItem key={path} value={path}>
                            {path}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Select loại validation */}
                  <div className="space-y-2">
                    <Label>Loại validation</Label>
                    <Select
                      value={newRule.type}
                      onValueChange={(value) => setNewRule({ ...newRule, type: value as ValidationRule["type"] })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="required">Bắt buộc</SelectItem>
                        <SelectItem value="maxLength">Độ dài tối đa</SelectItem>
                        <SelectItem value="minLength">Độ dài tối thiểu</SelectItem>
                        <SelectItem value="pattern">Pattern (Regex)</SelectItem>
                        <SelectItem value="numeric">Số</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Input giá trị (chỉ hiện với một số loại validation) */}
                  {(newRule.type === "maxLength" || newRule.type === "minLength" || newRule.type === "pattern") && (
                    <div className="space-y-2">
                      <Label>Giá trị</Label>
                      <Input
                        value={newRule.value || ""}
                        onChange={(e) => setNewRule({ ...newRule, value: e.target.value })}
                        placeholder={newRule.type === "pattern" ? "Nhập regex pattern..." : "Nhập số..."}
                      />
                    </div>
                  )}

                  {/* Input thông báo lỗi tùy chỉnh */}
                  <div className="space-y-2">
                    <Label>Thông báo lỗi (tùy chọn)</Label>
                    <Input
                      value={newRule.message || ""}
                      onChange={(e) => setNewRule({ ...newRule, message: e.target.value })}
                      placeholder="Thông báo lỗi tùy chỉnh..."
                    />
                  </div>

                  <Button onClick={addRule} className="w-full">
                    Thêm rule
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Danh sách Rules hiện tại */}
          <div className="space-y-2">
            <h4 className="font-medium">Rules hiện tại ({rules.length})</h4>
            {rules.length === 0 ? (
              <p className="text-sm text-muted-foreground">Chưa có rule nào. Thêm rule để bắt đầu validation.</p>
            ) : (
              <div className="space-y-2">
                {rules.map((rule) => (
                  <div key={rule.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {/* Switch bật/tắt rule */}
                      <Switch checked={rule.enabled} onCheckedChange={() => toggleRule(rule.id)} />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{rule.field}</span>
                          <Badge variant="outline" className="text-xs">
                            {rule.type}
                          </Badge>
                          {/* Hiển thị giá trị tham số nếu có */}
                          {rule.value && (
                            <Badge variant="secondary" className="text-xs">
                              {rule.value}
                            </Badge>
                          )}
                        </div>
                        {/* Hiển thị thông báo lỗi tùy chỉnh nếu có */}
                        {rule.message && <p className="text-xs text-muted-foreground mt-1">{rule.message}</p>}
                      </div>
                    </div>
                    {/* Nút xóa rule */}
                    <Button size="sm" variant="destructive" onClick={() => removeRule(rule.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hiển thị kết quả validation - Lỗi */}
          {validationErrors.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium flex items-center gap-2">
                <XCircle className="h-4 w-4 text-destructive" />
                Lỗi validation ({validationErrors.length})
              </h4>
              <div className="space-y-2">
                {validationErrors.map((error, index) => (
                  <Alert key={index} variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>{error.field}:</strong> {error.message}
                    </AlertDescription>
                  </Alert>
                ))}
              </div>
            </div>
          )}

          {/* Hiển thị kết quả validation - Thành công */}
          {validationErrors.length === 0 && rules.length > 0 && (
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>Tất cả dữ liệu đều hợp lệ!</AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
