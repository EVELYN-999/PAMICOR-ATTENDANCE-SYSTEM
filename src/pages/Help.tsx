import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus, FileSignature, Clock, Users, AlertCircle, CheckCircle } from "lucide-react";

const Help = () => {
  const navigate = useNavigate();

  const tutorials = [
    {
      id: "add-attendance",
      icon: UserPlus,
      title: "How to Add Attendance",
      steps: [
        "Click the 'ADD ATTENDANCE' button on the home page",
        "Select your category (Employee, Visitor, or Contractor)",
        "Enter your full name in the name field",
        "Select your department from the dropdown menu",
        "Select your position from the dropdown menu",
        "Sign in the signature box using your finger or mouse",
        "Click 'Submit Attendance' to record your attendance"
      ]
    },
    {
      id: "signature",
      icon: FileSignature,
      title: "How to Sign",
      steps: [
        "Look for the signature box with 'Sign here' text",
        "Use your finger (on touch devices) or mouse to draw your signature",
        "If you make a mistake, click 'Clear Signature' to start over",
        "Your signature is required before you can submit"
      ]
    },
    {
      id: "late-arrival",
      icon: Clock,
      title: "Late Arrival Information",
      steps: [
        "The system automatically tracks your arrival time",
        "If you arrive after the scheduled meeting time, you will be marked as late",
        "The number of minutes late will be recorded",
        "Late arrivals are reported to administrators"
      ]
    },
    {
      id: "person-types",
      icon: Users,
      title: "Person Categories Explained",
      steps: [
        "Employee: Regular staff members of Pamicor Ghana LTD",
        "Visitor: External guests attending meetings",
        "Contractor: External workers or consultants",
        "Select the category that best describes your role"
      ]
    },
    {
      id: "no-meeting",
      icon: AlertCircle,
      title: "No Active Meeting Error",
      steps: [
        "If you see 'No Active Meeting', a meeting hasn't been started yet",
        "Please wait for the administrator to activate the meeting",
        "Contact the meeting conductor if this seems incorrect",
        "Only one meeting can be active at a time"
      ]
    },
    {
      id: "success",
      icon: CheckCircle,
      title: "Successful Submission",
      steps: [
        "After submitting, you'll see a green success screen",
        "Your attendance has been recorded in the system",
        "The form will automatically reset after a few seconds",
        "You can close the app or sign in again for another person"
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/10">
      {/* Header */}
      <header className="p-4 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-primary">Help Desk</h1>
            <p className="text-sm text-muted-foreground">Tutorials & Guides</p>
          </div>
        </div>
      </header>

      <main className="p-4 md:p-6 max-w-3xl mx-auto">
        {/* Introduction */}
        <Card className="mb-6 bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-foreground mb-2">
              Welcome to the Help Center
            </h2>
            <p className="text-muted-foreground">
              Find answers to common questions and learn how to use the Digital Attendance System. 
              Click on any topic below to expand the instructions.
            </p>
          </CardContent>
        </Card>

        {/* Tutorials */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Tutorials & Guides</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {tutorials.map((tutorial) => {
                const IconComponent = tutorial.icon;
                return (
                  <AccordionItem key={tutorial.id} value={tutorial.id}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <IconComponent className="h-5 w-5 text-primary" />
                        </div>
                        <span className="text-left font-medium">{tutorial.title}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="pl-12 space-y-3">
                        {tutorial.steps.map((step, index) => (
                          <div key={index} className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-6 h-6 bg-primary/20 text-primary rounded-full flex items-center justify-center text-sm font-medium">
                              {index + 1}
                            </span>
                            <p className="text-muted-foreground">{step}</p>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </CardContent>
        </Card>

        {/* Contact Info */}
        <Card className="mt-6 bg-muted/30">
          <CardContent className="p-6 text-center">
            <h3 className="font-semibold text-foreground mb-2">Need More Help?</h3>
            <p className="text-sm text-muted-foreground">
              Contact your department administrator or the IT support team for additional assistance.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Help;
