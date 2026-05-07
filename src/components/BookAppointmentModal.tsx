import { useState, useEffect } from "react";
import { format } from "date-fns";
import { CalendarIcon, Clock, MapPin, User, Loader2, CheckCircle, Wallet, CreditCard, Building2 } from "lucide-react";
import { PaymentMethodSelector } from "@/components/payments/PaymentMethodSelector";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface Provider {
  id: string;
  full_name: string;
  provider_type: string;
  address: string;
  phone_number: string;
  distance_km?: number;
}

interface ProviderServiceItem {
  id: string;
  service_name: string;
  description: string | null;
  price: number | null;
  currency: string;
  duration_minutes: number | null;
}

interface BookAppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider?: Provider;
  onSuccess?: () => void;
}

const timeSlots = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30"
];

const serviceTypes = [
  { value: "consultation", label: "Consultation" },
  { value: "checkup", label: "General Checkup" },
  { value: "followup", label: "Follow-up Visit" },
  { value: "lab_test", label: "Lab Test" },
  { value: "prescription", label: "Prescription Refill" },
  { value: "emergency", label: "Emergency Care" },
  { value: "other", label: "Other" },
];

const BookAppointmentModal = ({
  isOpen,
  onClose,
  provider,
  onSuccess,
}: BookAppointmentModalProps) => {
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState<string>();
  const [serviceType, setServiceType] = useState<string>();
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [providerServices, setProviderServices] = useState<ProviderServiceItem[]>([]);
  const [selectedProviderService, setSelectedProviderService] = useState<ProviderServiceItem | null>(null);
  const [step, setStep] = useState<"details" | "payment">("details");
  const [pendingAppointmentId, setPendingAppointmentId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");

  const { toast } = useToast();
  const { user } = useAuth();

  const DEFAULT_FEE = 5000;
  const consultationFee = selectedProviderService?.price ?? DEFAULT_FEE;

  const invokeWallet = async (action: string, body?: any) => {
    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
    const url = `https://${projectId}.supabase.co/functions/v1/dot-wallet?action=${action}`;
    const session = (await supabase.auth.getSession()).data.session;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session?.access_token}`,
        "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      const { data } = await supabase
        .from("patients")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (data) setPatientId(data.id);

      // Fetch wallet balance
      try {
        const walletData = await invokeWallet("get-wallet");
        if (walletData?.wallet) {
          setHasWallet(true);
          setWalletBalance(walletData.wallet.balance);
        }
      } catch {
        // No wallet - that's fine
      }
    };
    
    fetchData();
  }, [user]);

  // Fetch provider services
  useEffect(() => {
    const fetchServices = async () => {
      if (!provider?.id) return;
      const { data } = await supabase
        .from("provider_services")
        .select("id, service_name, description, price, currency, duration_minutes")
        .eq("provider_id", provider.id)
        .eq("is_active", true)
        .order("price", { ascending: true });
      setProviderServices((data || []) as ProviderServiceItem[]);
    };
    if (isOpen) fetchServices();
  }, [provider?.id, isOpen]);

  const handleSubmit = async () => {
    if (!date || !time || !provider || !patientId) {
      toast({
        title: "Missing Information",
        description: "Please select a date and time for your appointment.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: insertedAppointment, error } = await supabase.from("appointments").insert({
        patient_id: patientId,
        provider_id: provider.id,
        appointment_date: format(date, "yyyy-MM-dd"),
        appointment_time: time,
        service_type: selectedProviderService?.service_name || serviceType || "consultation",
        patient_notes: notes || null,
        status: "pending",
      }).select("id").single();

      if (error) throw error;

      // Process wallet payment if selected
      if (paymentMethod === "wallet") {
        const payResult = await invokeWallet("pay-appointment", {
          appointmentId: insertedAppointment.id,
          amount: consultationFee,
        });

        if (payResult?.error) {
          toast({
            title: "Payment Failed",
            description: payResult.error,
            variant: "destructive",
          });
          // Appointment is created but unpaid — don't block
        } else {
          setWalletBalance(payResult.newBalance);
        }
      }

      // Send confirmation notification (non-blocking)
      try {
        await supabase.functions.invoke("send-appointment-notification", {
          body: { appointmentId: insertedAppointment.id, type: "confirmation" },
        });
      } catch (notifyError) {
        console.error("Failed to send notification:", notifyError);
      }

      setIsSuccess(true);
      
      setTimeout(() => {
        toast({
          title: paymentMethod === "wallet" ? "Appointment Booked & Paid" : "Appointment Requested",
          description: paymentMethod === "wallet"
            ? `₦${consultationFee.toLocaleString()} paid from your wallet. Appointment with ${provider.full_name} confirmed.`
            : `Your appointment with ${provider.full_name} has been requested.`,
        });
        onSuccess?.();
        handleClose();
      }, 1500);
    } catch (error: any) {
      console.error("Booking error:", error);
      toast({
        title: "Booking Failed",
        description: error.message || "Failed to book appointment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setDate(undefined);
    setTime(undefined);
    setServiceType(undefined);
    setSelectedProviderService(null);
    setNotes("");
    setPaymentMethod("pay_later");
    setIsSuccess(false);
    onClose();
  };

  const formatProviderType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  if (isSuccess) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Appointment Requested!</h3>
            <p className="text-muted-foreground">
              Your appointment request has been sent to {provider?.full_name}. 
              They will confirm your booking shortly.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Book Appointment</DialogTitle>
          <DialogDescription>
            Schedule an appointment with a healthcare provider
          </DialogDescription>
        </DialogHeader>

        {provider && (
          <div className="bg-muted/50 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-secondary" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold">{provider.full_name}</h4>
                <p className="text-sm text-muted-foreground">
                  {formatProviderType(provider.provider_type)}
                </p>
                <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                  <MapPin className="w-3 h-3" />
                  {provider.address}
                  {provider.distance_km && (
                    <span className="ml-2 text-primary font-medium">
                      {provider.distance_km} km away
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {/* Date Selection */}
          <div className="space-y-2">
            <Label>Select Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  disabled={(date) => date < new Date()}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Time Selection */}
          <div className="space-y-2">
            <Label>Select Time</Label>
            <Select value={time} onValueChange={setTime}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a time slot">
                  {time && (
                    <span className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      {time}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {timeSlots.map((slot) => (
                  <SelectItem key={slot} value={slot}>
                    {slot}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Service Type */}
          <div className="space-y-2">
            <Label>Service Type</Label>
            {providerServices.length > 0 ? (
              <div className="space-y-2">
                {providerServices.map((svc) => (
                  <div
                    key={svc.id}
                    onClick={() => {
                      setSelectedProviderService(svc);
                      setServiceType(svc.service_name);
                    }}
                    className={cn(
                      "flex items-start justify-between p-3 rounded-lg border cursor-pointer transition-colors",
                      selectedProviderService?.id === svc.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/50"
                    )}
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <h4 className="text-sm font-medium text-foreground">{svc.service_name}</h4>
                      {svc.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{svc.description}</p>
                      )}
                      {svc.duration_minutes && (
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground mt-1">
                          <Clock className="w-3 h-3" />
                          {svc.duration_minutes} min
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                      {svc.price ? `₦${svc.price.toLocaleString()}` : "Free"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <Select value={serviceType} onValueChange={setServiceType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select service type" />
                </SelectTrigger>
                <SelectContent>
                  {serviceTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Additional Notes (Optional)</Label>
            <Textarea
              placeholder="Describe your symptoms or reason for visit..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Payment Method */}
          <div className="space-y-3">
            <Label>Payment Method</Label>
            <div className="bg-muted/50 rounded-lg p-3 mb-2">
              <p className="text-sm font-medium text-foreground">Consultation Fee: ₦{consultationFee.toLocaleString()}</p>
            </div>
            <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="space-y-2">
              <div className="flex items-center space-x-3 border rounded-lg p-3 hover:bg-muted/50 transition-colors">
                <RadioGroupItem value="wallet" id="wallet" disabled={!hasWallet || (walletBalance !== null && walletBalance < consultationFee)} />
                <label htmlFor="wallet" className="flex-1 cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">Pay with imisiPay Wallet</span>
                    </div>
                    {hasWallet && walletBalance !== null && (
                      <span className={cn(
                        "text-xs font-medium",
                        walletBalance >= consultationFee ? "text-primary" : "text-destructive"
                      )}>
                        Bal: ₦{walletBalance.toLocaleString()}
                      </span>
                    )}
                  </div>
                  {!hasWallet && (
                    <p className="text-xs text-muted-foreground mt-1">No wallet found. Create one in the Wallet page.</p>
                  )}
                  {hasWallet && walletBalance !== null && walletBalance < consultationFee && (
                    <p className="text-xs text-destructive mt-1">Insufficient balance. Please fund your wallet.</p>
                  )}
                </label>
              </div>
              <div className="flex items-center space-x-3 border rounded-lg p-3 hover:bg-muted/50 transition-colors">
                <RadioGroupItem value="pay_later" id="pay_later" />
                <label htmlFor="pay_later" className="cursor-pointer">
                  <span className="text-sm font-medium">Pay at facility</span>
                  <p className="text-xs text-muted-foreground">Pay when you visit the provider</p>
                </label>
              </div>
            </RadioGroup>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="outline" onClick={handleClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!date || !time || isSubmitting || !patientId || (paymentMethod === "wallet" && (!hasWallet || (walletBalance !== null && walletBalance < consultationFee)))}
            className="flex-1"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {paymentMethod === "wallet" ? "Processing Payment..." : "Booking..."}
              </>
            ) : paymentMethod === "wallet" ? (
              `Pay ₦${consultationFee.toLocaleString()} & Book`
            ) : (
              "Confirm Booking"
            )}
          </Button>
        </div>

        {!patientId && user && (
          <p className="text-sm text-amber-600 text-center mt-2">
            Please complete your patient profile to book appointments.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BookAppointmentModal;