import { Service } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit2, Trash2, Scissors } from "lucide-react";

interface ServiceListItemProps {
  service: Service;
  isAuthenticated: boolean;
  onEdit: (service: Service) => void;
  onDelete: (id: string) => void;
}

export function ServiceListItem({ service, isAuthenticated, onEdit, onDelete }: ServiceListItemProps) {
  const formatPrice = (dollars: number | string) => {
    const num = Number(dollars);
    return `$${Number.isInteger(num) ? num : num.toFixed(2)}`;
  };

  return (
    <div 
      className="flex items-center gap-4 p-4 bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 hover-elevate"
      data-testid={`list-item-service-${service.id}`}
    >
      {service.imageUrl ? (
        <img 
          src={service.imageUrl} 
          alt={service.name}
          className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
        />
      ) : (
        <div className="w-16 h-16 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
          <Scissors className="w-6 h-6 text-zinc-400" />
        </div>
      )}
      
      <div className="flex-grow min-w-0">
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
          {service.name}
        </h3>
        <p className="text-lg font-bold text-primary">
          {formatPrice(service.price)}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-sm text-muted-foreground">Status:</span>
          {service.isActive ? (
            <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs">
              Active
            </Badge>
          ) : (
            <Badge variant="outline" className="text-zinc-400 text-xs">
              Inactive
            </Badge>
          )}
        </div>
      </div>

      {isAuthenticated && (
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => onEdit(service)}
            data-testid={`button-edit-${service.id}`}
          >
            <Edit2 className="w-4 h-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => onDelete(service.id)}
            data-testid={`button-delete-${service.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
