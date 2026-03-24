import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Calendar, Scissors, TrendingUp } from "lucide-react";

export default function AdminDashboard() {
  const { user } = useAuth();

  if (!user || !["admin", "super_admin"].includes(user.role)) {
    return null;
  }

  const { data: analytics, isLoading } = useQuery({
    queryKey: ["/admin/analytics/summary"],
  });

  const { data: bookings } = useQuery({
    queryKey: ["/admin/bookings"],
  });

  const { data: barbers } = useQuery({
    queryKey: ["/admin/barbers"],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" data-testid="text-admin-title">Admin Dashboard</h1>
        <span className="text-sm text-muted-foreground" data-testid="text-user-role">
          Role: {user?.role}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card data-testid="card-total-bookings">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{bookings?.length || 0}</div>
          </CardContent>
        </Card>

        <Card data-testid="card-total-barbers">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Barbers</CardTitle>
            <Scissors className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{barbers?.length || 0}</div>
          </CardContent>
        </Card>

        <Card data-testid="card-pending-approvals">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {barbers?.filter((b: any) => b.status === "pending")?.length || 0}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-admin-actions">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Admin Actions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics?.totalActions || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card data-testid="card-recent-bookings">
          <CardHeader>
            <CardTitle>Recent Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {bookings?.slice(0, 5).map((booking: any) => (
                <div key={booking.id} className="flex justify-between items-center py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium">{booking.clientName}</p>
                    <p className="text-sm text-muted-foreground">{booking.service}</p>
                  </div>
                  <span className="text-sm">{booking.status}</span>
                </div>
              ))}
              {(!bookings || bookings.length === 0) && (
                <p className="text-muted-foreground">No bookings yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-barber-management">
          <CardHeader>
            <CardTitle>Barber Management</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {barbers?.slice(0, 5).map((barber: any) => (
                <div key={barber.id} className="flex justify-between items-center py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium">{barber.display_name}</p>
                    <p className="text-sm text-muted-foreground">{barber.status}</p>
                  </div>
                  {barber.status === "pending" && (
                    <Button size="sm" data-testid={`button-approve-${barber.id}`}>
                      Approve
                    </Button>
                  )}
                </div>
              ))}
              {(!barbers || barbers.length === 0) && (
                <p className="text-muted-foreground">No barbers registered</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
