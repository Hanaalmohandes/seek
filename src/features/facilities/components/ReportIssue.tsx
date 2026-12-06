import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Input } from '@/components/ui/Input';
import { reportCategories, validateReport, type Issue } from '../logic';
import { submitIssue } from '../services/catalog';
import { useCatalog } from '../hooks/useCatalog';

export function ReportIssue({ facilityId }: { facilityId: string }) {
  const { mode } = useCatalog();
  const status = mode;
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const [category, setCategory] = useState<Issue['category']>('Incorrect information'),
    [feedback, setFeedback] = useState('');
  const submitting = useRef(false);
  async function submit() {
    if (submitting.current) return;
    const issue = { facilityId, message, category };
    const error = validateReport(issue);
    if (error) {
      setFeedback(error);
      return;
    }
    submitting.current = true;
    setBusy(true);
    setFeedback('');
    try {
      await submitIssue(issue);
      setMessage('');
      setOpen(false);
      setFeedback('Report received.');
    } catch {
      setFeedback('Report could not be sent. Check your connection and try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <Card className="gap-3">
      {open ? (
        <>
          <Text className="font-heavy text-lg text-navy">Report a facility problem</Text>
          <View className="flex-row flex-wrap gap-2">
            {reportCategories.map((c) => (
              <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
            ))}
          </View>
          <Input
            value={message}
            onChangeText={setMessage}
            accessibilityLabel="Problem description"
            placeholder="Describe the problem (10–500 characters)"
            multiline
            maxLength={500}
            editable={!busy}
          />
          <AppButton
            label={busy ? 'Sending…' : 'Send report'}
            disabled={busy}
            onPress={() => void submit()}
          />
          <AppButton
            label="Cancel report"
            variant="ghost"
            disabled={busy}
            onPress={() => {
              setOpen(false);
              setFeedback('');
            }}
          />
        </>
      ) : (
        <AppButton
          label="Report a problem"
          variant="secondary"
          disabled={status !== 'live'}
          onPress={() => {
            setOpen(true);
            setFeedback('');
          }}
        />
      )}
      {status !== 'live' && (
        <Text className="font-body text-sm text-slate">
          A live campus connection is needed to send a report.
        </Text>
      )}
      {!!feedback && (
        <Text accessibilityLiveRegion="polite" className="font-semibold text-sm text-navy">
          {feedback}
        </Text>
      )}
    </Card>
  );
}
