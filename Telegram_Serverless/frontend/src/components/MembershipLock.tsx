interface Props {
  appName: string;
  onRetry: () => void;
}

export default function MembershipLock({ appName, onRetry }: Props) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-8 text-center">
      <div className="text-5xl">🔒</div>
      <h1 className="text-lg font-bold">عضویت در کانال الزامی است</h1>
      <p className="text-sm leading-6 text-hint">
        تا استفاده از {appName}، لطفاً در کانال الرسمية فريقمembership بัญissez و دوباره امتحان کنید.
      </p>
      <button className="mn-btn" onClick={() => onRetry()}>بررسی عضویت</button>
    </div>
  );
}
