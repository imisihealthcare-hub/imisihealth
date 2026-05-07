import HealthAssistantChat from "@/components/HealthAssistantChat";

const DashboardAssistant = () => {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Flora · imisi Health Assistant</h1>
        <p className="text-muted-foreground mt-1">
          Chat with Flora, your personal health assistant on imisi Health, to triage symptoms, find verified providers, book appointments, and pay — all in one place.
        </p>
      </div>
      <HealthAssistantChat />
    </div>
  );
};

export default DashboardAssistant;
