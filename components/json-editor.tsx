"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Trash2, Plus } from "lucide-react"

interface JsonEditorProps {
  title: string // Tiêu đề hiển thị của bảng
  data: any // Dữ liệu JSON cần chỉnh sửa
  onChange: (newData: any) => void // Callback khi dữ liệu thay đổi
}

interface Column {
  key: string // Key duy nhất của cột (có thể là nested như "ds_hang.Tên hàng")
  path: string[] // Đường dẫn để truy cập dữ liệu trong JSON
  type: string // Kiểu dữ liệu (string, number, boolean, etc.)
  displayName: string // Tên hiển thị của cột
}

interface TableRow {
  id: string // ID duy nhất của dòng
  values: { [key: string]: any } // Giá trị của các cột trong dòng này
  arrayIndex?: number // Index trong array (nếu dòng này thuộc về một array)
  arrayPath?: string[] // Đường dẫn đến array chứa dòng này
}

export function JsonEditor({ title, data, onChange }: JsonEditorProps) {
  const [editableData, setEditableData] = useState<any>(data) // Dữ liệu có thể chỉnh sửa
  const [columns, setColumns] = useState<Column[]>([]) // Danh sách các cột của bảng
  const [rows, setRows] = useState<TableRow[]>([]) // Danh sách các dòng của bảng

  // Effect để cập nhật dữ liệu khi props thay đổi
  useEffect(() => {
    setEditableData(data)
    analyzeStructure(data)
  }, [data])

  // Phân tích cấu trúc JSON để tạo columns và rows
  const analyzeStructure = (jsonData: any) => {
    if (!jsonData || typeof jsonData !== "object") return

    const foundColumns: Column[] = []
    const foundRows: TableRow[] = []

    // Hàm đệ quy để tìm tất cả các trường trong JSON
    const findAllFields = (obj: any, path: string[] = []) => {
      Object.entries(obj).forEach(([key, value]) => {
        const currentPath = [...path, key]

        if (Array.isArray(value) && value.length > 0 && typeof value[0] === "object") {
          // Nếu là array of objects, flatten các trường con thành các cột riêng biệt
          const firstItem = value[0]
          Object.keys(firstItem).forEach((subKey) => {
            foundColumns.push({
              key: `${key}.${subKey}`,
              path: [key, subKey], // Đường dẫn đơn giản cho array items
              type: typeof firstItem[subKey],
              displayName: subKey,
            })
          })
        } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
          // Nếu là object, đệ quy tìm các trường con
          findAllFields(value, currentPath)
        } else {
          // Trường đơn (primitive values)
          foundColumns.push({
            key,
            path: currentPath,
            type: Array.isArray(value) ? "array" : typeof value,
            displayName: key,
          })
        }
      })
    }

    findAllFields(jsonData)

    // Tạo các dòng dữ liệu cho bảng
    const createRows = () => {
      const newRows: TableRow[] = []

      // Tìm array lớn nhất để xác định số dòng cần tạo
      let maxRows = 1
      Object.entries(jsonData).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          maxRows = Math.max(maxRows, value.length)
        }
      })

      // Tạo từng dòng với dữ liệu tương ứng
      for (let i = 0; i < maxRows; i++) {
        const rowValues: { [key: string]: any } = {}

        foundColumns.forEach((column) => {
          const value = getValueByPath(jsonData, column.path, i)
          rowValues[column.key] = value
        })

        newRows.push({
          id: `row-${i}`,
          values: rowValues,
          arrayIndex: i,
        })
      }

      return newRows
    }

    setColumns(foundColumns)
    setRows(createRows())
  }

  // Lấy giá trị từ JSON theo đường dẫn và index array
  const getValueByPath = (obj: any, path: string[], arrayIndex = 0): any => {
    if (!obj || path.length === 0) return ""

    // Xử lý trường hợp path có 2 phần và phần đầu là array
    if (path.length === 2) {
      const [arrayKey, fieldKey] = path
      if (Array.isArray(obj[arrayKey])) {
        const arrayItem = obj[arrayKey][arrayIndex]
        return arrayItem ? arrayItem[fieldKey] : ""
      }
    }

    // Xử lý trường đơn (không nested)
    if (path.length === 1) {
      return obj[path[0]] ?? ""
    }

    // Fallback cho nested objects phức tạp
    let current = obj
    for (const key of path) {
      if (current === null || current === undefined) return ""
      current = current[key]
    }

    return current ?? ""
  }

  // Cập nhật giá trị trong JSON theo đường dẫn và index array
  const updateValueByPath = (obj: any, path: string[], value: any, arrayIndex = 0): any => {
    const newObj = JSON.parse(JSON.stringify(obj)) // Deep clone để tránh mutation

    // Xử lý trường hợp path có 2 phần và phần đầu là array
    if (path.length === 2) {
      const [arrayKey, fieldKey] = path
      if (Array.isArray(newObj[arrayKey])) {
        // Đảm bảo array có đủ phần tử
        while (newObj[arrayKey].length <= arrayIndex) {
          newObj[arrayKey].push({})
        }
        newObj[arrayKey][arrayIndex][fieldKey] = value
        return newObj
      }
    }

    // Xử lý trường đơn
    if (path.length === 1) {
      newObj[path[0]] = value
      return newObj
    }

    // Fallback cho nested objects
    let current = newObj
    for (let i = 0; i < path.length - 1; i++) {
      const key = path[i]
      if (!current[key]) current[key] = {}
      current = current[key]
    }
    current[path[path.length - 1]] = value

    return newObj
  }

  // Xử lý khi người dùng thay đổi giá trị trong ô
  const handleCellChange = (rowId: string, columnKey: string, value: string) => {
    const row = rows.find((r) => r.id === rowId)
    const column = columns.find((c) => c.key === columnKey)

    if (!row || !column) return

    // Chuyển đổi giá trị theo kiểu dữ liệu
    let convertedValue: any = value
    switch (column.type) {
      case "number":
        convertedValue = value === "" ? "" : Number.parseFloat(value) || 0
        break
      case "boolean":
        convertedValue = value === "true"
        break
      default:
        convertedValue = value
    }

    // Cập nhật dữ liệu và thông báo cho component cha
    const newData = updateValueByPath(editableData, column.path, convertedValue, row.arrayIndex || 0)
    setEditableData(newData)
    onChange(newData)

    // Cập nhật state local của rows
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, values: { ...r.values, [columnKey]: convertedValue } } : r)),
    )
  }

  // Thêm dòng mới vào bảng
  const handleAddRow = () => {
    const newRowIndex = rows.length
    const rowValues: { [key: string]: any } = {}

    // Tạo giá trị mặc định cho dòng mới
    columns.forEach((column) => {
      rowValues[column.key] = column.type === "number" ? 0 : ""
    })

    const newRow: TableRow = {
      id: `row-${newRowIndex}`,
      values: rowValues,
      arrayIndex: newRowIndex,
    }

    setRows((prev) => [...prev, newRow])

    // Cập nhật cấu trúc dữ liệu thực tế
    const newData = { ...editableData }
    Object.entries(newData).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        const template = value[0] || {} // Sử dụng item đầu tiên làm template
        const newItem = { ...template }
        Object.keys(newItem).forEach((k) => {
          newItem[k] = typeof newItem[k] === "number" ? 0 : ""
        })
        newData[key] = [...value, newItem]
      }
    })

    setEditableData(newData)
    onChange(newData)
  }

  // Xóa dòng khỏi bảng
  const handleDeleteRow = (rowId: string) => {
    const rowIndex = rows.findIndex((r) => r.id === rowId)
    if (rowIndex === -1) return

    setRows((prev) => prev.filter((r) => r.id !== rowId))

    // Cập nhật cấu trúc dữ liệu thực tế
    const newData = { ...editableData }
    Object.entries(newData).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        newData[key] = value.filter((_, index) => index !== rowIndex)
      }
    })

    setEditableData(newData)
    onChange(newData)
  }

  // Lấy màu sắc cho badge theo kiểu dữ liệu
  const getValueColor = (type: string): string => {
    switch (type) {
      case "string":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "number":
        return "bg-green-100 text-green-800 border-green-200"
      case "boolean":
        return "bg-purple-100 text-purple-800 border-purple-200"
      case "object":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "array":
        return "bg-pink-100 text-pink-800 border-pink-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg capitalize flex items-center gap-2">
            {title}
            <Badge variant="default" className="text-xs">
              Có thể chỉnh sửa
            </Badge>
          </CardTitle>
          <Button size="sm" variant="outline" onClick={handleAddRow}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm dòng
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {columns.length > 0 ? (
          <div className="overflow-x-auto">
            <div className="border rounded-lg overflow-hidden min-w-max relative">
              {/* Header của bảng với tên cột và kiểu dữ liệu */}
              <div className="bg-muted/50 border-b flex">
                <div className="sticky left-0 z-10 bg-muted/50 border-r">
                  <div className="p-3 bg-background w-16 flex flex-col gap-1">
                    <span className="text-sm font-medium">STT</span>
                  </div>
                </div>

                <div
                  className="grid gap-px flex-1"
                  style={{ gridTemplateColumns: `repeat(${columns.length + 1}, minmax(150px, 200px))` }}
                >
                  {columns.map((column) => (
                    <div key={column.key} className="p-3 bg-background">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-medium truncate">{column.displayName}</span>
                        <Badge variant="outline" className={`text-xs w-fit ${getValueColor(column.type)}`}>
                          {column.type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  <div className="p-3 bg-background">
                    <span className="text-sm font-medium">Thao tác</span>
                  </div>
                </div>
              </div>

              {/* Nội dung bảng với các dòng dữ liệu */}
              <div className="divide-y">
                {rows.map((row, index) => (
                  <div key={row.id} className="hover:bg-muted/20 flex">
                    <div className="sticky left-0 z-10 bg-background border-r">
                      <div className="p-2 w-16 flex items-center justify-center">
                        <span className="text-sm font-medium text-muted-foreground">{index + 1}</span>
                      </div>
                    </div>

                    <div
                      className="grid gap-px flex-1"
                      style={{ gridTemplateColumns: `repeat(${columns.length + 1}, minmax(150px, 200px))` }}
                    >
                      {columns.map((column) => (
                        <div key={`${row.id}-${column.key}`} className="p-2 bg-background">
                          {/* Render input khác nhau tùy theo kiểu dữ liệu */}
                          {column.type === "boolean" ? (
                            <Select
                              value={String(row.values[column.key] || false)}
                              onValueChange={(value) => handleCellChange(row.id, column.key, value)}
                            >
                              <SelectTrigger className="h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">true</SelectItem>
                                <SelectItem value="false">false</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input
                              type={column.type === "number" ? "number" : "text"}
                              value={String(row.values[column.key] || "")}
                              onChange={(e) => handleCellChange(row.id, column.key, e.target.value)}
                              className="h-8 text-sm"
                              placeholder={`Nhập ${column.type}...`}
                            />
                          )}
                        </div>
                      ))}
                      {/* Cột thao tác với nút xóa */}
                      <div className="p-2 bg-background">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteRow(row.id)}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-muted-foreground">Không có dữ liệu để hiển thị</div>
        )}
      </CardContent>
    </Card>
  )
}
