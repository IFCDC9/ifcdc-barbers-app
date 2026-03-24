import { Service } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Clock, DollarSign, Edit2, Trash2, Scissors } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { theme } from "@/theme";

interface ServiceCardProps {
  service: Service;
  isAuthenticated: boolean;
  onEdit: (service: Service) => void;
  onDelete: (id: string) => void;
}

export function ServiceCard({ service, isAuthenticated, onEdit, onDelete }: ServiceCardProps) {
  const formatPrice = (dollars: number | string) => {
    const num = Number(dollars);
    return `$${Number.isInteger(num) ? num : num.toFixed(2)}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      layout
    >
      <div 
        className="h-full flex flex-col group overflow-hidden rounded-xl border transition-all duration-300 hover:border-opacity-50"
        style={{ 
          backgroundColor: theme.colors.bgSecondary,
          borderColor: `${theme.colors.gold}30`
        }}
        data-testid={`card-service-${service.id}`}
      >
        {/* Gold accent line on hover */}
        <div 
          className="h-1 w-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ backgroundColor: theme.colors.gold }}
        />
        
        {/* Image */}
        {service.imageUrl ? (
          <div className="w-full h-44 overflow-hidden">
            <img 
              src={service.imageUrl} 
              alt={service.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        ) : (
          <div 
            className="w-full h-44 flex items-center justify-center"
            style={{ backgroundColor: theme.colors.bgPrimary }}
          >
            <Scissors className="w-12 h-12" style={{ color: theme.colors.muted }} />
          </div>
        )}
        
        {/* Content */}
        <div className="p-5 flex-grow flex flex-col">
          <div className="flex justify-between items-start gap-3 mb-3">
            <h3 
              className="text-lg font-bold line-clamp-2 leading-tight"
              style={{ color: theme.colors.textPrimary }}
            >
              {service.name}
            </h3>
            {service.isActive ? (
              <Badge 
                className="shrink-0 text-xs font-medium px-2 py-0.5"
                style={{ 
                  backgroundColor: `${theme.colors.success}20`,
                  color: theme.colors.success
                }}
              >
                Active
              </Badge>
            ) : (
              <Badge 
                variant="outline" 
                className="shrink-0 text-xs"
                style={{ 
                  borderColor: theme.colors.muted,
                  color: theme.colors.muted
                }}
              >
                Inactive
              </Badge>
            )}
          </div>
          
          <p 
            className="text-sm leading-relaxed min-h-[3rem] line-clamp-3 mb-4 flex-grow"
            style={{ color: theme.colors.textSecondary }}
          >
            {service.description || "No description available"}
          </p>
          
          {/* Price & Duration */}
          <div className="flex flex-wrap items-center gap-3">
            <div 
              className="flex items-center text-sm font-semibold px-3 py-1.5 rounded-full"
              style={{ 
                backgroundColor: `${theme.colors.gold}15`,
                color: theme.colors.gold
              }}
            >
              <DollarSign className="w-4 h-4 mr-1" />
              {formatPrice(service.price)}
            </div>
            <div 
              className="flex items-center text-sm font-medium px-3 py-1.5 rounded-full"
              style={{ 
                backgroundColor: theme.colors.bgPrimary,
                color: theme.colors.textSecondary
              }}
            >
              <Clock className="w-3.5 h-3.5 mr-1.5 opacity-70" />
              {service.duration} mins
            </div>
          </div>
        </div>

        {/* Admin Actions */}
        {isAuthenticated && (
          <div 
            className="flex gap-2 p-4 pt-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200"
          >
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1 border"
              style={{ 
                borderColor: `${theme.colors.gold}40`,
                color: theme.colors.gold
              }}
              onClick={() => onEdit(service)}
              data-testid={`button-edit-service-${service.id}`}
            >
              <Edit2 className="w-4 h-4 mr-2" />
              Edit
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              className="flex-1 border"
              style={{ 
                borderColor: `${theme.colors.error}40`,
                color: theme.colors.error
              }}
              onClick={() => onDelete(service.id)}
              data-testid={`button-delete-service-${service.id}`}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
