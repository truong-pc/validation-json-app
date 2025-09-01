import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface JsonViewerProps {
  title: string // Tiêu đề hiển thị của component
  data: any // Dữ liệu JSON cần hiển thị (chỉ đọc)
}

export function JsonViewer({ title, data }: JsonViewerProps) {
  // Chuyển đổi giá trị thành string để hiển thị
  const renderValue = (value: any): string => {
    if (typeof value === "object" && value !== null) {
      // Với object/array, format JSON với thụt lề đẹp
      return JSON.stringify(value, null, 2)
    }
    // Với primitive values, chuyển thành string
    return String(value)
  }

  // Xác định kiểu dữ liệu của giá trị
  const getValueType = (value: any): string => {
    if (value === null) return "null"
    if (Array.isArray(value)) return "array"
    return typeof value
  }

  // Lấy màu sắc tương ứng với từng kiểu dữ liệu
  const getValueColor = (type: string): string => {
    switch (type) {
      case "string":
        return "bg-blue-100 text-blue-800"
      case "number":
        return "bg-green-100 text-green-800"
      case "boolean":
        return "bg-purple-100 text-purple-800"
      case "object":
        return "bg-orange-100 text-orange-800"
      case "array":
        return "bg-pink-100 text-pink-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg capitalize flex items-center gap-2">
          {title}
          {/* Hiển thị badge "Chỉ đọc" cho area header */}
          {title.toLowerCase() === "area header" && (
            <Badge variant="secondary" className="text-xs">
              Chỉ đọc
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {typeof data === "object" && data !== null ? (
            // Hiển thị từng key-value pair của object
            Object.entries(data).map(([key, value]) => {
              const valueType = getValueType(value)
              return (
                <div
                  key={key}
                  className="flex items-start justify-between p-4 bg-card border rounded-lg hover:bg-muted/30 transition-colors"
                >
                  <div className="flex-1 space-y-2">
                    {/* Header với tên trường và badge kiểu dữ liệu */}
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{key}</span>
                      <Badge variant="outline" className={`text-xs ${getValueColor(valueType)}`}>
                        {valueType}
                      </Badge>
                    </div>
                    {/* Nội dung giá trị với styling monospace */}
                    <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded font-mono border-l-2 border-primary/20">
                      {renderValue(value)}
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            // Hiển thị cho primitive values (không phải object)
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className={`text-xs ${getValueColor(getValueType(data))}`}>
                  {getValueType(data)}
                </Badge>
              </div>
              <div className="font-mono text-sm bg-background p-3 rounded border">{renderValue(data)}</div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
