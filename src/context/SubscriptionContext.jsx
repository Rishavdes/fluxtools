import { createContext, useContext, useState } from 'react';

const SubscriptionContext = createContext();

export function SubscriptionProvider({ children }) {
  const [plan, setPlan] = useState(() => localStorage.getItem('flux-plan') || 'free');
  const isPro = plan === 'pro' || plan === 'business';
  const isBusiness = plan === 'business';

  const upgrade = (newPlan) => { setPlan(newPlan); localStorage.setItem('flux-plan', newPlan); };

  return (
    <SubscriptionContext.Provider value={{ plan, isPro, isBusiness, upgrade }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export const useSubscription = () => useContext(SubscriptionContext);
