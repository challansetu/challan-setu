const steps = [
  { step: '01', title: 'Enter your vehicle number', description: 'So we know which challans to review.' },
  { step: '02', title: 'Share your contact details', description: 'Your name and mobile number.' },
  { step: '03', title: 'We verify your challan details', description: 'Our team checks your pending challans and the settlement options available.' },
  { step: '04', title: 'Settle legally and hassle-free', description: 'We guide you through the next steps to settle your challan — no court visit needed.' },
];

const BRAND_YELLOW = '#f5c842';

export function HowItWorksSteps() {
  return (
    <section className="py-8">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6 text-left">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-none">How it works</h2>
          <p className="text-gray-500 text-sm leading-relaxed mt-3">What happens after you submit your vehicle number.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-7">
          {steps.map((step) => (
            <div key={step.step} className="flex items-start gap-4">
              <span className="text-4xl font-black leading-none shrink-0" style={{ color: BRAND_YELLOW }}>
                {step.step}
              </span>
              <div className="pt-1">
                <h3 className="font-bold text-gray-900 text-sm mb-1">{step.title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
