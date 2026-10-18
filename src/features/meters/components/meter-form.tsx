'use client';

import { useMemo, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useI18n } from '@/i18n/provider';
import { createMeter, updateMeter } from '../api/service';
import type { Meter, MeterAggregationType, MeterOperator } from '../api/types';
import { meterSchema, type MeterFormValues } from '../schemas';

type Condition = MeterFormValues['groups'][number]['clauses'][number];
type Group = MeterFormValues['groups'][number];

const aggregationTypes: MeterAggregationType[] = ['count', 'sum', 'max', 'last'];
const maxFilterGroups = 10;
const maxConditionsPerGroup = 10;
const operators: MeterOperator[] = [
  'equals',
  'not_equals',
  'greater_than',
  'greater_than_or_equals',
  'less_than',
  'less_than_or_equals',
  'contains',
  'does_not_contain'
];

function newCondition(): Condition {
  return { key: '', operator: 'equals', value: '', value_type: 'string' };
}

function newGroup(): Group {
  return { conjunction: 'and', clauses: [] };
}

function supportsValueType(operator: MeterOperator) {
  return operator === 'equals' || operator === 'not_equals';
}

function fixedValueType(operator: MeterOperator): 'string' | 'number' {
  return operator === 'contains' || operator === 'does_not_contain' ? 'string' : 'number';
}

function valueForOperator(operator: MeterOperator, value: Condition['value']) {
  if (supportsValueType(operator)) return value;
  if (fixedValueType(operator) === 'number') return typeof value === 'number' ? value : 0;
  return String(value ?? '');
}

function labelFor(t: (key: string) => string, key: string) {
  const labels: Record<string, string> = {
    count: 'pages.products.count',
    sum: 'pages.products.sum',
    max: 'pages.products.max',
    last: 'pages.products.last',
    equals: 'pages.products.equals',
    not_equals: 'pages.products.notEquals',
    greater_than: 'pages.products.greaterThan',
    greater_than_or_equals: 'pages.products.greaterThanOrEquals',
    less_than: 'pages.products.lessThan',
    less_than_or_equals: 'pages.products.lessThanOrEquals',
    contains: 'pages.products.contains',
    does_not_contain: 'pages.products.doesNotContain'
  };
  return labels[key] ? t(labels[key]) : key;
}

export default function MeterForm({
  onCreated,
  onCancel,
  initialMeter,
  hidePayloadExample = false
}: {
  onCreated?: (meter: Awaited<ReturnType<typeof createMeter>>) => void;
  onCancel?: () => void;
  initialMeter?: Meter | null;
  hidePayloadExample?: boolean;
} = {}) {
  const { t } = useI18n();
  const router = useRouter();
  const [name, setName] = useState(initialMeter?.name ?? '');
  const [description, setDescription] = useState(initialMeter?.description ?? '');
  const [eventName, setEventName] = useState(initialMeter?.event_name ?? '');
  const [aggregationType, setAggregationType] = useState<MeterAggregationType>(
    initialMeter?.aggregation.type ?? 'count'
  );
  const [aggregationKey, setAggregationKey] = useState(initialMeter?.aggregation.key ?? '');
  const [measurementUnit, setMeasurementUnit] = useState(initialMeter?.measurement_unit ?? '');
  const [filterEnabled, setFilterEnabled] = useState(
    initialMeter?.filter_enabled ?? Boolean(initialMeter?.filter)
  );
  const [filterConjunction, setFilterConjunction] = useState<'and' | 'or'>(
    initialMeter?.filter?.conjunction ?? 'and'
  );
  const [groups, setGroups] = useState<Group[]>(initialMeter?.filter?.groups ?? []);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const payloadPreview = useMemo(() => {
    const metadata: Record<string, string | number | boolean> = {};
    if (aggregationType !== 'count' && aggregationKey.trim()) metadata[aggregationKey.trim()] = 0;
    if (filterEnabled) {
      for (const group of groups) {
        for (const condition of group.clauses) {
          if (condition.key.trim()) {
            metadata[condition.key.trim()] =
              condition.value_type === 'number'
                ? 0
                : condition.value_type === 'boolean'
                  ? true
                  : '<VALUE>';
          }
        }
      }
    }
    return JSON.stringify(
      {
        event_id: '<UNIQUE_ID>',
        customer_id: '<CUSTOMER_ID>',
        event_name: eventName || '<EVENT_NAME>',
        timestamp: '<TIMESTAMP>',
        ...(Object.keys(metadata).length > 0 ? { metadata } : {})
      },
      null,
      2
    );
  }, [aggregationKey, aggregationType, eventName, filterEnabled, groups]);

  function updateGroup(index: number, update: (group: Group) => Group) {
    setGroups((current) =>
      current.map((group, groupIndex) => (groupIndex === index ? update(group) : group))
    );
  }

  function updateCondition(
    groupIndex: number,
    conditionIndex: number,
    update: (condition: Condition) => Condition
  ) {
    updateGroup(groupIndex, (group) => ({
      ...group,
      clauses: group.clauses.map((condition, index) =>
        index === conditionIndex ? update(condition) : condition
      )
    }));
  }

  async function submit() {
    setError('');
    setFieldErrors({});
    const normalizedGroups = groups.map((group) => ({
      ...group,
      clauses: group.clauses.map((condition) => {
        if (supportsValueType(condition.operator)) return condition;
        return {
          ...condition,
          value_type: fixedValueType(condition.operator),
          value: valueForOperator(condition.operator, condition.value)
        };
      })
    }));
    const values = {
      name,
      description,
      eventName,
      aggregationType,
      aggregationKey: aggregationType === 'count' ? '' : aggregationKey,
      measurementUnit,
      filterEnabled,
      filterConjunction,
      groups: normalizedGroups
    } satisfies MeterFormValues;

    const nextFieldErrors: Record<string, string> = {};
    if (!name.trim()) nextFieldErrors.name = t('pages.products.meterNameRequired');
    if (!eventName.trim()) nextFieldErrors.eventName = t('pages.products.eventNameRequired');
    if (!measurementUnit.trim())
      nextFieldErrors.measurementUnit = t('pages.products.measurementUnitRequired');
    if (aggregationType !== 'count' && !aggregationKey.trim()) {
      nextFieldErrors.aggregationKey = t('pages.products.aggregationKeyRequired');
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    if (filterEnabled && groups.length > maxFilterGroups) {
      setError(t('pages.products.meterMaxFilterGroups'));
      return;
    }
    if (filterEnabled && groups.some((group) => group.clauses.length > maxConditionsPerGroup)) {
      setError(t('pages.products.meterMaxConditionsPerGroup'));
      return;
    }

    const parsed = meterSchema.safeParse(values);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const isFilterPropertyError = issue?.path.at(-1) === 'key';
      const validationMessage = isFilterPropertyError
        ? t('pages.products.filterPropertyRequired')
        : (issue?.message ?? t('pages.products.meterCreateError'));
      if (isFilterPropertyError) toast.error(validationMessage);
      else setError(validationMessage);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: parsed.data.name,
        description: parsed.data.description,
        event_name: parsed.data.eventName,
        measurement_unit: parsed.data.measurementUnit,
        aggregation_type: parsed.data.aggregationType,
        aggregation_key: parsed.data.aggregationKey || undefined,
        filter_enabled: parsed.data.filterEnabled,
        filter: {
          conjunction: parsed.data.filterConjunction,
          groups: parsed.data.groups
        }
      };
      const meter = initialMeter
        ? await updateMeter(initialMeter.id, payload)
        : await createMeter(payload);
      toast.success(
        initialMeter ? t('pages.products.meterUpdated') : t('pages.products.meterCreated')
      );
      onCreated?.(meter);
      if (onCreated) return;
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: 'meter-created', meter }, window.location.origin);
        window.close();
      } else {
        router.push('/dashboard/product');
      }
    } catch {
      const errorMessage = initialMeter
        ? t('pages.products.meterUpdateError')
        : t('pages.products.meterCreateError');
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className={`grid w-full items-start gap-6 ${hidePayloadExample ? '' : 'lg:grid-cols-[minmax(0,1fr)_24rem]'}`}
    >
      <Card>
        <CardHeader>
          <CardTitle>{t('pages.products.meterName')}</CardTitle>
        </CardHeader>
        <CardContent className='space-y-6 pb-10'>
          <FormField
            label={t('pages.products.meterName')}
            hint={t('pages.products.meterNameHint')}
            required
            error={fieldErrors.name}
          >
            <Input
              aria-invalid={!!fieldErrors.name}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setFieldErrors((current) => ({ ...current, name: '' }));
              }}
              placeholder={t('pages.products.meterNamePlaceholder')}
            />
          </FormField>
          <FormField
            label={t('pages.products.meterDescription')}
            hint={t('pages.products.meterDescriptionHint')}
          >
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t('pages.products.meterDescriptionPlaceholder')}
            />
          </FormField>
          <FormField
            label={t('pages.products.eventName')}
            hint={t('pages.products.eventNameHint')}
            required
            error={fieldErrors.eventName}
          >
            <Input
              aria-invalid={!!fieldErrors.eventName}
              value={eventName}
              onChange={(event) => {
                setEventName(event.target.value);
                setFieldErrors((current) => ({ ...current, eventName: '' }));
              }}
              placeholder={t('pages.products.eventNamePlaceholder')}
            />
          </FormField>
          <FormField
            label={t('pages.products.aggregationType')}
            hint={t('pages.products.aggregationTypeHint')}
            required
          >
            <select
              className='border-input bg-background h-10 w-full rounded-md border px-3 text-sm'
              value={aggregationType}
              onChange={(event) => setAggregationType(event.target.value as MeterAggregationType)}
            >
              {aggregationTypes.map((type) => (
                <option key={type} value={type}>
                  {labelFor(t, type)}
                </option>
              ))}
            </select>
          </FormField>
          {aggregationType !== 'count' && (
            <FormField
              label={t('pages.products.aggregationKey')}
              hint={t('pages.products.aggregationKeyHint')}
              required
              error={fieldErrors.aggregationKey}
            >
              <Input
                aria-invalid={!!fieldErrors.aggregationKey}
                value={aggregationKey}
                onChange={(event) => {
                  setAggregationKey(event.target.value);
                  setFieldErrors((current) => ({ ...current, aggregationKey: '' }));
                }}
                placeholder={t('pages.products.aggregationKeyPlaceholder')}
              />
            </FormField>
          )}
          <FormField
            label={t('pages.products.measurementUnit')}
            hint={t('pages.products.measurementUnitHint')}
            required
            error={fieldErrors.measurementUnit}
          >
            <Input
              aria-invalid={!!fieldErrors.measurementUnit}
              value={measurementUnit}
              onChange={(event) => {
                setMeasurementUnit(event.target.value);
                setFieldErrors((current) => ({ ...current, measurementUnit: '' }));
              }}
              placeholder={t('pages.products.measurementUnitPlaceholder')}
            />
          </FormField>
          <div className='mt-4 space-y-3 border-t pt-7'>
            <div className='flex items-center justify-between gap-4'>
              <div>
                <p className='text-sm font-medium'>{t('pages.products.enableEventFiltering')}</p>
                <p className='text-muted-foreground text-xs'>
                  {t('pages.products.enableEventFilteringHint')}
                </p>
              </div>
              <Switch checked={filterEnabled} onCheckedChange={setFilterEnabled} />
            </div>
            {filterEnabled && (
              <FilterEditor
                groups={groups}
                setGroups={setGroups}
                filterConjunction={filterConjunction}
                setFilterConjunction={setFilterConjunction}
                t={t}
                updateGroup={updateGroup}
                updateCondition={updateCondition}
              />
            )}
          </div>
          {error && <p className='text-destructive text-sm'>{error}</p>}
        </CardContent>
      </Card>
      {!hidePayloadExample && (
        <div className='space-y-4 lg:sticky lg:top-6 lg:self-start'>
          <Card className='h-fit'>
            <CardHeader>
              <CardTitle>{t('pages.products.eventPayloadExample')}</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className='bg-muted max-h-[34rem] overflow-auto rounded-lg border p-4 text-xs leading-5'>
                {payloadPreview}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}
      <div className='flex justify-between gap-2 lg:col-start-1'>
        <Button type='button' variant='outline' onClick={onCancel ?? (() => router.back())}>
          {t('common.cancel')}
        </Button>
        <LoadingButton type='button' loading={saving} onClick={() => void submit()}>
          {t('pages.products.createNewMeter')}
        </LoadingButton>
      </div>
    </div>
  );
}

function FormField({
  label,
  hint,
  required,
  error,
  children
}: {
  label: string;
  hint: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className='space-y-2'>
      <label className='text-sm font-medium'>
        {label}
        {required && <span className='text-destructive ml-1'>*</span>}
      </label>
      <p className='text-muted-foreground text-xs'>{hint}</p>
      {children}
      {error && <p className='text-destructive text-xs'>{error}</p>}
    </div>
  );
}

function FilterEditor({
  groups,
  setGroups,
  filterConjunction,
  setFilterConjunction,
  t,
  updateGroup,
  updateCondition
}: {
  groups: Group[];
  setGroups: Dispatch<SetStateAction<Group[]>>;
  filterConjunction: 'and' | 'or';
  setFilterConjunction: (value: 'and' | 'or') => void;
  t: (key: string) => string;
  updateGroup: (index: number, update: (group: Group) => Group) => void;
  updateCondition: (
    groupIndex: number,
    conditionIndex: number,
    update: (condition: Condition) => Condition
  ) => void;
}) {
  return (
    <div className='space-y-3 rounded-lg border p-3'>
      {groups.length >= 2 && (
        <div className='flex items-center gap-2 text-sm'>
          <span>{t('pages.products.matchGroups')}</span>
          <select
            className='border-input bg-background h-9 rounded-md border px-2'
            value={filterConjunction}
            onChange={(event) => setFilterConjunction(event.target.value as 'and' | 'or')}
          >
            <option value='and'>AND</option>
            <option value='or'>OR</option>
          </select>
          <span className='text-muted-foreground'>{t('pages.products.ofFollowingGroups')}</span>
        </div>
      )}
      {groups.map((group, groupIndex) => (
        <div key={groupIndex} className='space-y-3 rounded-lg border p-3'>
          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2 text-sm font-medium'>
              <span>
                {t('pages.products.group')} {groupIndex + 1}
              </span>
              {group.clauses.length >= 2 && (
                <>
                  <select
                    className='border-input bg-background h-8 rounded-md border px-2 text-xs'
                    value={group.conjunction}
                    onChange={(event) =>
                      updateGroup(groupIndex, (current) => ({
                        ...current,
                        conjunction: event.target.value as 'and' | 'or'
                      }))
                    }
                  >
                    <option value='and'>AND</option>
                    <option value='or'>OR</option>
                  </select>
                  <span className='text-muted-foreground text-xs'>
                    {t('pages.products.conditionsMustMatch')}
                  </span>
                </>
              )}
            </div>
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              onClick={() =>
                setGroups((current) => current.filter((_, index) => index !== groupIndex))
              }
            >
              ×
            </Button>
          </div>
          {group.clauses.map((condition, conditionIndex) => (
            <div
              key={conditionIndex}
              className='grid gap-2 md:grid-cols-[repeat(4,minmax(0,1fr))_auto]'
            >
              <Input
                className='h-10 min-w-0 w-full'
                value={condition.key}
                onChange={(event) =>
                  updateCondition(groupIndex, conditionIndex, (current) => ({
                    ...current,
                    key: event.target.value
                  }))
                }
                placeholder={t('pages.products.propertyKey')}
              />
              <select
                className='border-input bg-background h-10 min-w-0 w-full rounded-md border px-2 text-sm'
                value={condition.operator}
                onChange={(event) =>
                  updateCondition(groupIndex, conditionIndex, (current) => {
                    const operator = event.target.value as MeterOperator;
                    return {
                      ...current,
                      operator,
                      value_type: supportsValueType(operator)
                        ? current.value_type
                        : fixedValueType(operator),
                      value: valueForOperator(operator, current.value)
                    };
                  })
                }
              >
                {operators.map((operator) => (
                  <option key={operator} value={operator}>
                    {labelFor(t, operator)}
                  </option>
                ))}
              </select>
              {supportsValueType(condition.operator) ? (
                <select
                  className='border-input bg-background h-10 min-w-0 w-full rounded-md border px-2 text-sm'
                  value={condition.value_type}
                  onChange={(event) =>
                    updateCondition(groupIndex, conditionIndex, (current) => ({
                      ...current,
                      value_type: event.target.value as 'string' | 'number' | 'boolean',
                      value:
                        event.target.value === 'number'
                          ? 0
                          : event.target.value === 'boolean'
                            ? true
                            : ''
                    }))
                  }
                >
                  <option value='string'>{t('pages.products.string')}</option>
                  <option value='number'>{t('pages.products.number')}</option>
                  <option value='boolean'>{t('pages.products.boolean')}</option>
                </select>
              ) : null}
              {supportsValueType(condition.operator) && condition.value_type === 'boolean' ? (
                <select
                  className='border-input bg-background h-10 min-w-0 w-full rounded-md border px-2 text-sm'
                  value={String(condition.value)}
                  onChange={(event) =>
                    updateCondition(groupIndex, conditionIndex, (current) => ({
                      ...current,
                      value: event.target.value === 'true'
                    }))
                  }
                >
                  <option value='true'>true</option>
                  <option value='false'>false</option>
                </select>
              ) : (
                <Input
                  className={`h-10 min-w-0 w-full ${supportsValueType(condition.operator) ? '' : 'md:col-span-2'}`}
                  type={
                    (supportsValueType(condition.operator) && condition.value_type === 'number') ||
                    (!supportsValueType(condition.operator) &&
                      fixedValueType(condition.operator) === 'number')
                      ? 'number'
                      : 'text'
                  }
                  value={condition.value as string | number}
                  onChange={(event) =>
                    updateCondition(groupIndex, conditionIndex, (current) => ({
                      ...current,
                      value:
                        (supportsValueType(condition.operator) &&
                          condition.value_type === 'number') ||
                        (!supportsValueType(condition.operator) &&
                          fixedValueType(condition.operator) === 'number')
                          ? Number(event.target.value)
                          : event.target.value
                    }))
                  }
                  placeholder={
                    !supportsValueType(condition.operator) &&
                    fixedValueType(condition.operator) === 'number'
                      ? t('pages.products.number')
                      : t('pages.products.valuePlaceholder')
                  }
                />
              )}
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                onClick={() =>
                  updateGroup(groupIndex, (current) => ({
                    ...current,
                    clauses: current.clauses.filter((_, index) => index !== conditionIndex)
                  }))
                }
              >
                ×
              </Button>
            </div>
          ))}
          <Button
            type='button'
            variant='secondary'
            size='sm'
            disabled={group.clauses.length >= maxConditionsPerGroup}
            onClick={() =>
              updateGroup(groupIndex, (current) => ({
                ...current,
                clauses: [...current.clauses, newCondition()]
              }))
            }
          >
            + {t('pages.products.addCondition')}
          </Button>
        </div>
      ))}
      <Button
        type='button'
        variant='secondary'
        size='sm'
        disabled={groups.length >= maxFilterGroups}
        onClick={() => setGroups((current) => [...current, newGroup()])}
      >
        + {t('pages.products.addGroup')}
      </Button>
    </div>
  );
}
