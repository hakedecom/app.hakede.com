'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import {
  cleanupEntitlementFiles,
  createEntitlement,
  deleteEntitlement,
  getEntitlementFileDownloadUrl,
  getEntitlementFiles,
  getEntitlementGrants,
  getEntitlements,
  updateEntitlement,
  uploadEntitlementFile
} from '../api/service';
import type {
  Entitlement,
  EntitlementFile,
  EntitlementGrant,
  EntitlementGrantStatus,
  EntitlementType,
  StagedEntitlementFile
} from '../api/types';

const integrations = [
  { type: 'digital_files' as const, labelKey: 'digitalFiles', icon: Icons.page, active: true },
  { type: 'license_key' as const, labelKey: 'licenseKeys', icon: Icons.key, active: true },
  { type: 'feature_flag' as const, labelKey: 'featureFlags', icon: Icons.sparkles, active: true }
  //{ type: 'github', labelKey: 'github', icon: Icons.github, active: false },
  //{ type: 'framer', labelKey: 'framer', icon: Icons.product, active: false },
  //{ type: 'discord', labelKey: 'discord', icon: Icons.discord, active: false },
  //{ type: 'telegram', labelKey: 'telegram', icon: Icons.send, active: false },
  //{ type: 'notion', labelKey: 'notion', icon: Icons.post, active: false }
] as const;

const maxEntitlementFiles = 10;
const maxEntitlementFileBytes = 500 * 1024 * 1024;

type FileUploadState = { progress: number; status: 'pending' | 'uploading' | 'complete' | 'error' };
type CustomerStatus = 'all' | 'pending' | 'delivered' | 'failed' | 'revoked';
type MetadataEntry = { key: string; value: string };

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
};

const getFileIcon = (file: File) => {
  if (file.type.startsWith('image/')) return Icons.media;
  if (file.name.toLowerCase().match(/\.(zip|rar|7z|tar|gz)$/)) return Icons.fileZip;
  return Icons.page;
};

const getStoredFileIcon = (file: EntitlementFile) => {
  if ((file.mime_type ?? '').startsWith('image/')) return Icons.media;
  if (file.file_name.toLowerCase().match(/\.(zip|rar|7z|tar|gz)$/)) return Icons.fileZip;
  return Icons.page;
};

const getEntitlementIcon = (type: string) => {
  switch (type) {
    case 'digital_files':
      return Icons.download;
    case 'license_key':
      return Icons.key;
    case 'feature_flag':
      return Icons.flag;
    case 'github':
      return Icons.github;
    case 'discord':
      return Icons.discord;
    case 'telegram':
      return Icons.send;
    case 'notion':
      return Icons.post;
    default:
      return Icons.product;
  }
};

const getEntitlementIconClass = (type: string) => {
  switch (type) {
    case 'license_key':
      return 'border-orange-200 bg-orange-50 text-orange-500 dark:border-orange-900 dark:bg-orange-950';
    case 'feature_flag':
      return 'border-teal-200 bg-teal-50 text-teal-500 dark:border-teal-900 dark:bg-teal-950';
    case 'github':
      return 'border-violet-200 bg-violet-50 text-violet-500 dark:border-violet-900 dark:bg-violet-950';
    default:
      return 'border-indigo-200 bg-indigo-50 text-indigo-500 dark:border-indigo-900 dark:bg-indigo-950';
  }
};

export default function EntitlementsPage() {
  const { t, locale } = useI18n();
  const externalLinkHint = t('pages.entitlements.externalLinkHint');
  const externalLinkInvalid = t('pages.entitlements.externalLinkInvalid');
  const localizedExternalLinkHint =
    externalLinkHint === 'pages.entitlements.externalLinkHint'
      ? locale === 'tr'
        ? 'İsteğe bağlıdır. Dosyaları buraya yüklüyorsanız boş bırakın. Tam bir http:// veya https:// adresi kullanın.'
        : 'Optional. Leave blank when you upload files here. Use a full http:// or https:// URL.'
      : externalLinkHint;
  const localizedExternalLinkInvalid =
    externalLinkInvalid === 'pages.entitlements.externalLinkInvalid'
      ? locale === 'tr'
        ? 'Geçerli bir http:// veya https:// adresi girin veya bu alanı boş bırakın.'
        : 'Enter a valid http:// or https:// URL, or leave this field blank.'
      : externalLinkInvalid;
  const [sheet, setSheet] = useState<EntitlementType | null>(null);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [nextEntitlementCursor, setNextEntitlementCursor] = useState<string | null>(null);
  const [loadingMoreEntitlements, setLoadingMoreEntitlements] = useState(false);
  const [selected, setSelected] = useState<Entitlement | null>(null);
  const [customerStatus, setCustomerStatus] = useState<CustomerStatus>('all');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerGrants, setCustomerGrants] = useState<EntitlementGrant[]>([]);
  const [customerGrantsLoading, setCustomerGrantsLoading] = useState(false);
  const [customerGrantsCursor, setCustomerGrantsCursor] = useState<string | null>(null);
  const [customerGrantsLoadingMore, setCustomerGrantsLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [externalDownloadUrl, setExternalDownloadUrl] = useState('');
  const [instructions, setInstructions] = useState('');
  const [featureId, setFeatureId] = useState('');
  const [activationLimit, setActivationLimit] = useState('1');
  const [unlimitedActivations, setUnlimitedActivations] = useState(false);
  const [fulfillmentMode, setFulfillmentMode] = useState<'auto' | 'manual'>('auto');
  const [noExpiration, setNoExpiration] = useState(false);
  const [licenseDuration, setLicenseDuration] = useState('');
  const [licensePeriod, setLicensePeriod] = useState('');
  const [activationMessage, setActivationMessage] = useState('');
  const [metadataEnabled, setMetadataEnabled] = useState(false);
  const [metadataEntries, setMetadataEntries] = useState<MetadataEntry[]>([]);
  const [metadataError, setMetadataError] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [existingFiles, setExistingFiles] = useState<EntitlementFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [removedFileIds, setRemovedFileIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<Entitlement | null>(null);
  const [fileUploadStates, setFileUploadStates] = useState<FileUploadState[]>([]);
  const [nameError, setNameError] = useState(false);
  const [featureIdError, setFeatureIdError] = useState(false);
  const [descriptionError, setDescriptionError] = useState(false);
  const [filesError, setFilesError] = useState(false);
  const [externalUrlError, setExternalUrlError] = useState(false);
  const [licenseConfigError, setLicenseConfigError] = useState(false);
  const selectedEntitlementId = selected?.id;
  const uploadProgress =
    files.length > 0
      ? Math.round(
          fileUploadStates.reduce((total, state) => total + state.progress, 0) / files.length
        )
      : 0;

  const loadEntitlements = async () => {
    try {
      const response = await getEntitlements();
      setEntitlements(response.items);
      setNextEntitlementCursor(response.next_cursor);
    } catch (error) {
      toast.error(t('pages.entitlements.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const loadMoreEntitlements = async () => {
    if (!nextEntitlementCursor || loadingMoreEntitlements) return;
    setLoadingMoreEntitlements(true);
    try {
      const response = await getEntitlements(nextEntitlementCursor);
      setEntitlements((current) => [...current, ...response.items]);
      setNextEntitlementCursor(response.next_cursor);
    } catch (error) {
      toast.error(t('pages.entitlements.loadError'));
    } finally {
      setLoadingMoreEntitlements(false);
    }
  };

  useEffect(() => {
    void loadEntitlements();
  }, []);

  useEffect(() => {
    if (!selectedEntitlementId) {
      setCustomerGrants([]);
      setCustomerGrantsCursor(null);
      return;
    }
    let cancelled = false;
    const status: EntitlementGrantStatus | 'all' =
      customerStatus === 'all'
        ? 'all'
        : ((customerStatus[0].toUpperCase() + customerStatus.slice(1)) as EntitlementGrantStatus);
    setCustomerGrantsLoading(true);
    setCustomerGrantsCursor(null);
    void getEntitlementGrants(selectedEntitlementId, { search: customerSearch, status })
      .then((response) => {
        if (!cancelled) {
          setCustomerGrants(response.items);
          setCustomerGrantsCursor(response.next_cursor);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCustomerGrants([]);
          toast.error(t('pages.entitlements.customersLoadError'));
        }
      })
      .finally(() => {
        if (!cancelled) setCustomerGrantsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customerSearch, customerStatus, selectedEntitlementId, t]);

  const loadMoreCustomerGrants = async () => {
    if (!selectedEntitlementId || !customerGrantsCursor || customerGrantsLoadingMore) return;
    const status: EntitlementGrantStatus | 'all' =
      customerStatus === 'all'
        ? 'all'
        : ((customerStatus[0].toUpperCase() + customerStatus.slice(1)) as EntitlementGrantStatus);
    setCustomerGrantsLoadingMore(true);
    try {
      const response = await getEntitlementGrants(selectedEntitlementId, {
        search: customerSearch,
        status,
        before: customerGrantsCursor
      });
      setCustomerGrants((current) => [...current, ...response.items]);
      setCustomerGrantsCursor(response.next_cursor);
    } catch {
      toast.error(t('pages.entitlements.customersLoadError'));
    } finally {
      setCustomerGrantsLoadingMore(false);
    }
  };

  const closeSheet = () => {
    setSheet(null);
    setName('');
    setDescription('');
    setExternalDownloadUrl('');
    setInstructions('');
    setFeatureId('');
    setActivationLimit('1');
    setUnlimitedActivations(false);
    setFulfillmentMode('auto');
    setNoExpiration(false);
    setLicenseDuration('');
    setLicensePeriod('');
    setActivationMessage('');
    setMetadataEnabled(false);
    setMetadataEntries([]);
    setMetadataError(false);
    setFiles([]);
    setExistingFiles([]);
    setFilesLoading(false);
    setRemovedFileIds([]);
    setEditing(null);
    setFileUploadStates([]);
    setNameError(false);
    setFeatureIdError(false);
    setDescriptionError(false);
    setExternalUrlError(false);
    setFilesError(false);
    setLicenseConfigError(false);
  };

  const openEdit = async (item: Entitlement) => {
    if (!['digital_files', 'license_key', 'feature_flag'].includes(item.type)) return;
    setEditing(item);
    setSheet(item.type);
    setName(item.name);
    setDescription(item.description ?? '');
    const configuration = item.configuration;
    setExternalDownloadUrl(
      typeof configuration.external_url === 'string' ? configuration.external_url : ''
    );
    setInstructions(
      typeof configuration.instructions === 'string' ? configuration.instructions : ''
    );
    setFeatureId(typeof configuration.feature_id === 'string' ? configuration.feature_id : '');
    setUnlimitedActivations(configuration.activations_limit === null);
    setActivationLimit(
      typeof configuration.activations_limit === 'number'
        ? String(configuration.activations_limit)
        : '1'
    );
    setFulfillmentMode(configuration.fulfillment_mode === 'manual' ? 'manual' : 'auto');
    setNoExpiration(configuration.no_expiration === true);
    setLicenseDuration(
      typeof configuration.license_duration === 'number'
        ? String(configuration.license_duration)
        : ''
    );
    setLicensePeriod(
      typeof configuration.license_period === 'string' ? configuration.license_period : ''
    );
    setActivationMessage(
      typeof configuration.activation_message === 'string' ? configuration.activation_message : ''
    );
    const existingMetadataEntries = Object.entries(item.metadata ?? {}).map(([key, value]) => ({
      key,
      value: String(value)
    }));
    setMetadataEnabled(configuration.metadata_enabled === true);
    setMetadataEntries(
      configuration.metadata_enabled === true && existingMetadataEntries.length === 0
        ? [{ key: '', value: '' }]
        : existingMetadataEntries
    );
    setMetadataError(false);
    setFeatureIdError(false);
    setDescriptionError(false);
    setExternalUrlError(false);
    setLicenseConfigError(false);
    if (item.type === 'digital_files') {
      setExistingFiles([]);
      setFilesLoading(true);
      try {
        setExistingFiles(await getEntitlementFiles(item.id));
      } catch {
        toast.error(t('fileUploader.loadFailed'));
      } finally {
        setFilesLoading(false);
      }
    } else {
      setFilesLoading(false);
    }
  };

  const saveEntitlement = async (type: EntitlementType) => {
    const missingName = !name.trim();
    const missingFiles =
      type === 'digital_files' && files.length === 0 && existingFiles.length === 0;
    const invalidLicenseConfig =
      type === 'license_key' &&
      ((!noExpiration && (!licenseDuration || !licensePeriod)) ||
        (!unlimitedActivations &&
          (!activationLimit || !/^\d+$/.test(activationLimit) || Number(activationLimit) < 1)));
    const invalidMetadata =
      type === 'feature_flag' &&
      metadataEnabled &&
      (metadataEntries.length === 0 ||
        metadataEntries.some((entry) => !entry.key.trim() || !entry.value.trim()));
    const externalUrl = externalDownloadUrl.trim();
    let invalidExternalUrl = false;
    if (type === 'digital_files' && externalUrl) {
      try {
        const parsed = new URL(externalUrl);
        invalidExternalUrl =
          !['http:', 'https:'].includes(parsed.protocol) ||
          !parsed.hostname ||
          externalUrl.length > 2048;
      } catch {
        invalidExternalUrl = true;
      }
    }
    const invalidFeatureFlagDetails =
      type === 'feature_flag' && (!featureId.trim() || !description.trim());
    setNameError(missingName);
    setFilesError(missingFiles);
    setExternalUrlError(invalidExternalUrl);
    setLicenseConfigError(invalidLicenseConfig);
    setMetadataError(invalidMetadata);
    setFeatureIdError(type === 'feature_flag' && !featureId.trim());
    setDescriptionError(type === 'feature_flag' && !description.trim());
    if (invalidMetadata) toast.error(t('pages.entitlements.metadataRequired'));
    if (
      missingName ||
      missingFiles ||
      invalidExternalUrl ||
      invalidLicenseConfig ||
      invalidMetadata ||
      invalidFeatureFlagDetails
    )
      return;
    setSaving(true);
    const stagedFiles: StagedEntitlementFile[] = [];
    setFileUploadStates(files.map(() => ({ progress: 0, status: 'pending' })));
    try {
      if (type === 'digital_files') {
        for (const [index, file] of files.entries()) {
          setFileUploadStates((current) =>
            current.map((state, stateIndex) =>
              stateIndex === index ? { ...state, status: 'uploading' } : state
            )
          );
          const stagedFile = await uploadEntitlementFile(file, (progress) => {
            setFileUploadStates((current) =>
              current.map((state, stateIndex) =>
                stateIndex === index ? { ...state, progress } : state
              )
            );
          });
          stagedFiles.push(stagedFile);
          setFileUploadStates((current) =>
            current.map((state, stateIndex) =>
              stateIndex === index ? { progress: 100, status: 'complete' } : state
            )
          );
        }
      }
      const input = {
        name: name.trim(),
        description: description.trim(),
        type,
        metadata:
          type === 'feature_flag' && metadataEnabled
            ? Object.fromEntries(
                metadataEntries.map((entry) => [entry.key.trim(), entry.value.trim()])
              )
            : {},
        files: stagedFiles,
        removed_file_ids: editing ? removedFileIds : [],
        configuration:
          type === 'digital_files'
            ? { external_url: externalUrl, instructions: instructions.trim() }
            : type === 'license_key'
              ? {
                  fulfillment_mode: fulfillmentMode,
                  no_expiration: noExpiration,
                  ...(!noExpiration
                    ? { license_duration: Number(licenseDuration), license_period: licensePeriod }
                    : {}),
                  activations_limit: unlimitedActivations ? null : Number(activationLimit),
                  activation_message: activationMessage.trim()
                }
              : {
                  feature_id: featureId.trim(),
                  feature_type: 'boolean',
                  metadata_enabled: metadataEnabled
                }
      };
      const item = editing
        ? await updateEntitlement(editing.id, input)
        : await createEntitlement(input);
      setEntitlements((current) =>
        editing
          ? current.map((currentItem) => (currentItem.id === item.id ? item : currentItem))
          : [item, ...current]
      );
      setSelected(item);
      toast.success(
        t(editing ? 'pages.entitlements.updateSuccess' : 'pages.entitlements.createSuccess')
      );
      closeSheet();
    } catch (error) {
      await cleanupEntitlementFiles(stagedFiles);
      setFileUploadStates((current) =>
        current.map((state) =>
          state.status === 'uploading' ? { ...state, status: 'error' } : state
        )
      );
      const message = error instanceof Error ? error.message : '';
      toast.error(
        message.startsWith('Bu dosyanın yüklenmesine izin verilmedi.')
          ? message
          : t('fileUploader.entitlementCreateFailed')
      );
    } finally {
      setSaving(false);
    }
  };

  const removeExistingFile = (file: EntitlementFile) => {
    setExistingFiles((current) => current.filter((currentFile) => currentFile.id !== file.id));
    setRemovedFileIds((current) => (current.includes(file.id) ? current : [...current, file.id]));
    setFilesError(false);
  };

  const removeAllFiles = () => {
    setFiles([]);
    setRemovedFileIds((current) => [
      ...new Set([...current, ...existingFiles.map((file) => file.id)])
    ]);
    setExistingFiles([]);
    setFilesError(true);
  };

  const handleDelete = async () => {
    if (!selected) return;
    setDeleting(true);
    try {
      await deleteEntitlement(selected.id);
      setEntitlements((current) => current.filter((item) => item.id !== selected.id));
      setSelected(null);
      setDeleteOpen(false);
      toast.success(t('pages.entitlements.deleteSuccess'));
    } catch {
      toast.error(t('pages.entitlements.deleteError'));
    } finally {
      setDeleting(false);
    }
  };

  const getTypeLabel = (type: string) => {
    const key = integrations.find((item) => item.type === type)?.labelKey ?? 'featureFlags';
    return t(`pages.entitlements.${key}`);
  };

  const getCustomerStatusLabel = (status: CustomerStatus) => {
    if (status === 'all') return t('pages.entitlements.allStatuses');
    return t(`pages.entitlements.${status}`);
  };

  if (loading) {
    return <EntitlementsLoadingSkeleton />;
  }

  return (
    <div className='space-y-4'>
      <h1 className='text-xl font-semibold'>{t('pages.entitlements.title')}</h1>
      <p className='-mt-3 text-sm text-muted-foreground'>{t('pages.entitlements.description')}</p>
      <div className='grid min-h-[calc(100vh-10rem)] grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]'>
        <section className='flex min-h-[620px] flex-col overflow-hidden rounded-xl border bg-background'>
          <div className='flex items-center justify-between border-b px-3 py-3'>
            <h2 className='text-sm font-medium'>{t('pages.entitlements.title')}</h2>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant='secondary'
                    size='icon'
                    aria-label={t('pages.entitlements.add')}
                  />
                }
              >
                <Icons.add className='size-4' />
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-56'>
                {integrations.map((item) => {
                  const Icon = item.icon;
                  return (
                    <DropdownMenuItem
                      key={item.type}
                      onClick={() => item.active && setSheet(item.type as EntitlementType)}
                      className='gap-2'
                    >
                      <Icon className='size-4 text-primary' />
                      {t(`pages.entitlements.${item.labelKey}`)}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className='flex-1 overflow-y-auto p-3'>
            {loading ? (
              <div className='flex flex-1 items-center justify-center text-sm text-muted-foreground'>
                {t('common.loading')}
              </div>
            ) : entitlements.length === 0 ? (
              <div className='flex h-full flex-col items-center justify-center px-6 text-center'>
                <span className='mb-3 flex size-11 items-center justify-center rounded-full bg-muted'>
                  <Icons.puzzle className='size-5 text-muted-foreground' />
                </span>
                <p className='text-sm font-medium'>{t('pages.entitlements.emptyTitle')}</p>
                <p className='mt-1 text-xs text-muted-foreground'>
                  {t('pages.entitlements.emptyDescription')}
                </p>
              </div>
            ) : (
              <div className='space-y-3'>
                {entitlements.map((item) => {
                  const Icon = getEntitlementIcon(item.type);
                  return (
                    <button
                      key={item.id}
                      type='button'
                      onClick={() => setSelected(item)}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left transition-colors hover:bg-muted/50 ${selected?.id === item.id ? 'bg-muted' : ''}`}
                    >
                      <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-lg border ${getEntitlementIconClass(item.type)}`}
                      >
                        <Icon className='size-5' />
                      </span>
                      <span className='min-w-0 flex-1'>
                        <span className='block truncate text-sm font-medium'>{item.name}</span>
                        <span className='mt-1 block truncate text-sm text-muted-foreground'>
                          {getTypeLabel(item.type)}
                        </span>
                      </span>
                      <span className='rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-600 dark:bg-emerald-950'>
                        {t('pages.entitlements.active')}
                      </span>
                    </button>
                  );
                })}
                {nextEntitlementCursor && (
                  <Button
                    className='w-full'
                    variant='outline'
                    disabled={loadingMoreEntitlements}
                    onClick={() => void loadMoreEntitlements()}
                  >
                    {t('common.loadMore')}
                  </Button>
                )}
              </div>
            )}
          </div>
        </section>

        <section className='min-h-[620px] rounded-xl border bg-background p-8'>
          {selected ? (
            (() => {
              const Icon = getEntitlementIcon(selected.type);
              return (
                <div className='space-y-7'>
                  <div className='flex items-start justify-between gap-4'>
                    <div className='flex items-center gap-3'>
                      <span
                        className={`flex size-10 items-center justify-center rounded-lg border ${getEntitlementIconClass(selected.type)}`}
                      >
                        <Icon className='size-5' />
                      </span>
                      <div>
                        <h2 className='text-lg font-semibold'>{selected.name}</h2>
                        <p className='text-sm text-muted-foreground'>
                          {getTypeLabel(selected.type)} <span className='px-1'>·</span>{' '}
                          <code className='text-xs'>{selected.id}</code>
                        </p>
                      </div>
                    </div>
                    <div className='flex gap-2'>
                      <Button variant='secondary' size='sm' onClick={() => void openEdit(selected)}>
                        <Icons.edit className='size-4' />
                        {t('pages.entitlements.edit')}
                      </Button>
                      <Button
                        variant='secondary'
                        size='icon'
                        aria-label={t('pages.entitlements.delete')}
                        onClick={() => setDeleteOpen(true)}
                      >
                        <Icons.trash className='size-4 text-destructive' />
                      </Button>
                    </div>
                  </div>
                  <div className='space-y-3'>
                    <h3 className='text-sm font-medium'>{t('pages.entitlements.activity')}</h3>
                    <div className='rounded-xl border p-5'>
                      <p className='text-sm text-muted-foreground'>
                        {t('pages.entitlements.totalGranted')}
                      </p>
                      <p className='mt-1 text-2xl font-semibold'>{selected.grant_count}</p>
                    </div>
                  </div>
                  <div className='space-y-3'>
                    <div className='flex flex-wrap items-center justify-between gap-3'>
                      <h3 className='text-sm font-medium'>{t('pages.entitlements.customers')}</h3>
                      <div className='flex gap-2'>
                        <div className='relative'>
                          <Icons.search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
                          <Input
                            className='w-52 pl-9'
                            value={customerSearch}
                            onChange={(event) => setCustomerSearch(event.target.value)}
                            placeholder={t('pages.entitlements.searchCustomer')}
                          />
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={<Button variant='secondary' size='sm' className='gap-2' />}
                          >
                            <Icons.filter className='size-4' />
                            {getCustomerStatusLabel(customerStatus)}
                            <Icons.chevronDown className='size-4' />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align='end' className='w-32'>
                            {(
                              [
                                'all',
                                'pending',
                                'delivered',
                                'failed',
                                'revoked'
                              ] as CustomerStatus[]
                            ).map((status) => (
                              <DropdownMenuItem
                                key={status}
                                onClick={() => setCustomerStatus(status)}
                              >
                                {getCustomerStatusLabel(status)}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                    <div className='overflow-hidden rounded-xl border'>
                      <div className='grid grid-cols-[1.2fr_1fr_1fr_80px] bg-muted/50 px-4 py-3 text-xs text-muted-foreground'>
                        <span>{t('pages.entitlements.customers')}</span>
                        <span>{t('pages.entitlements.dateAccessed')}</span>
                        <span>{t('pages.entitlements.status')}</span>
                        <span>{t('pages.entitlements.actions')}</span>
                      </div>
                      {customerGrantsLoading ? (
                        <div className='divide-y' aria-busy='true'>
                          {[0, 1, 2].map((item) => (
                            <div
                              key={item}
                              className='grid grid-cols-[1.2fr_1fr_1fr_80px] items-center gap-4 px-4 py-4'
                            >
                              <div className='space-y-2'>
                                <Skeleton className='h-4 w-32' />
                                <Skeleton className='h-3 w-44' />
                              </div>
                              <Skeleton className='h-4 w-24' />
                              <Skeleton className='h-6 w-20 rounded-md' />
                              <Skeleton className='h-4 w-8' />
                            </div>
                          ))}
                        </div>
                      ) : customerGrants.length === 0 ? (
                        <div className='flex min-h-24 items-center justify-center text-sm text-muted-foreground'>
                          {t('pages.entitlements.noCustomers')}
                        </div>
                      ) : (
                        <div className='divide-y'>
                          {customerGrants.map((grant) => (
                            <div
                              key={grant.id}
                              className='grid grid-cols-[1.2fr_1fr_1fr_80px] items-center gap-4 px-4 py-3 text-sm'
                            >
                              <div className='min-w-0'>
                                <p className='truncate font-medium'>{grant.customer_name}</p>
                                <p className='truncate text-xs text-muted-foreground'>
                                  {grant.customer_email}
                                </p>
                              </div>
                              <span className='text-muted-foreground'>
                                {new Date(grant.granted_at).toLocaleDateString()}
                              </span>
                              <span className='w-fit rounded-md border px-2 py-1 text-xs font-medium'>
                                {getCustomerStatusLabel(
                                  grant.status.toLowerCase() as CustomerStatus
                                )}
                              </span>
                              <span className='text-muted-foreground'>—</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {customerGrantsCursor && !customerGrantsLoading && (
                      <Button
                        variant='outline'
                        className='w-full'
                        disabled={customerGrantsLoadingMore}
                        onClick={() => void loadMoreCustomerGrants()}
                      >
                        {t('common.loadMore')}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className='flex h-full min-h-[560px] flex-col items-center justify-center text-center'>
              <span className='mb-4 flex size-16 items-center justify-center rounded-full bg-muted'>
                <Icons.puzzle className='size-7 text-muted-foreground' />
              </span>
              <p className='font-medium'>{t('pages.entitlements.noSelection')}</p>
              <p className='mt-1 text-sm text-muted-foreground'>
                {t('pages.entitlements.selectDescription')}
              </p>
            </div>
          )}
        </section>
      </div>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('pages.entitlements.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('pages.entitlements.deleteDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              {t('pages.entitlements.close')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {deleting ? t('pages.entitlements.deleting') : t('pages.entitlements.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Sheet open={sheet === 'digital_files'} onOpenChange={(open) => !open && closeSheet()}>
        <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:max-w-lg'>
          <SheetHeader className='border-b px-6 py-5'>
            <SheetTitle>
              {t(
                editing
                  ? 'pages.entitlements.editDigitalFiles'
                  : 'pages.entitlements.newDigitalFiles'
              )}
            </SheetTitle>
            <SheetDescription>{t('pages.entitlements.digitalFilesDescription')}</SheetDescription>
          </SheetHeader>
          <div className='space-y-5 px-6 py-6'>
            <FormField
              label={t('pages.entitlements.name')}
              required
              error={nameError ? t('pages.entitlements.nameRequired') : undefined}
            >
              <Input
                aria-invalid={nameError}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (event.target.value.trim()) setNameError(false);
                }}
                placeholder={t('pages.entitlements.namePlaceholder')}
              />
            </FormField>
            <div className='space-y-2'>
              <Label>
                {t('pages.entitlements.uploadFiles')}
                <span className='text-destructive'> *</span>
              </Label>
              <input
                id='entitlement-files-upload'
                type='file'
                multiple
                aria-label={t('pages.entitlements.selectFiles')}
                className='sr-only'
                onChange={(event) => {
                  const selectedFiles = Array.from(event.target.files ?? []);
                  const validFiles = selectedFiles.filter(
                    (file) => file.size <= maxEntitlementFileBytes
                  );
                  if (validFiles.length !== selectedFiles.length) {
                    toast.error(t('pages.entitlements.fileTooLarge'));
                  }
                  const remainingSlots = maxEntitlementFiles - existingFiles.length - files.length;
                  if (validFiles.length > remainingSlots) {
                    toast.error(t('pages.entitlements.maxFilesReached'));
                  }
                  if (validFiles.length > 0) setFilesError(false);
                  setFiles((current) => {
                    return [...current, ...validFiles].slice(0, current.length + remainingSlots);
                  });
                  event.currentTarget.value = '';
                }}
              />
              {filesLoading ? (
                <div
                  className='space-y-3 rounded-lg border p-3'
                  aria-busy='true'
                  aria-label={t('pages.entitlements.loadingFiles')}
                >
                  <div className='flex items-center justify-between'>
                    <Skeleton className='h-4 w-32' />
                    <Skeleton className='h-8 w-24' />
                  </div>
                  {[0, 1].map((item) => (
                    <div key={item} className='flex items-center gap-3 rounded-md border p-2'>
                      <Skeleton className='size-10 shrink-0 rounded-md' />
                      <div className='min-w-0 flex-1 space-y-2'>
                        <Skeleton className='h-4 w-3/5' />
                        <Skeleton className='h-3 w-1/4' />
                      </div>
                      <Skeleton className='size-5 rounded-md' />
                      <Skeleton className='size-5 rounded-md' />
                    </div>
                  ))}
                </div>
              ) : files.length === 0 && existingFiles.length === 0 ? (
                <label
                  htmlFor='entitlement-files-upload'
                  className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed text-center hover:bg-muted/30 ${filesError ? 'border-destructive' : ''}`}
                >
                  <Icons.page className='mb-3 size-6 text-muted-foreground' />
                  <span className='text-sm font-medium'>{t('pages.entitlements.uploadFiles')}</span>
                  <span className='mt-1 text-xs text-muted-foreground'>
                    {t('pages.entitlements.filesHint')}
                  </span>
                  <span className='mt-4 rounded-md bg-muted px-3 py-2 text-xs font-medium'>
                    {t('pages.entitlements.selectFiles')}
                  </span>
                </label>
              ) : (
                <div className='rounded-lg border p-3'>
                  <div className='mb-3 flex items-center justify-between'>
                    <span className='text-sm font-semibold'>
                      {t('pages.entitlements.uploadedFiles')} ({existingFiles.length + files.length}
                      )
                    </span>
                    {saving && files.length > 0 && (
                      <span className='text-xs font-medium text-muted-foreground'>
                        {uploadProgress}%
                      </span>
                    )}
                    <button
                      type='button'
                      className='inline-flex items-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-medium hover:bg-muted'
                      onClick={() => void removeAllFiles()}
                    >
                      <Icons.trash className='size-3.5' />
                      {t('pages.entitlements.removeAll')}
                    </button>
                  </div>
                  <ul className='space-y-1.5'>
                    {existingFiles.map((file) => {
                      const FileIcon = getStoredFileIcon(file);
                      return (
                        <li
                          key={file.id}
                          className='flex items-center gap-3 rounded-md border px-2 py-2'
                        >
                          <span className='flex size-10 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground'>
                            <FileIcon className='size-5' />
                          </span>
                          <span className='min-w-0 flex-1'>
                            <span className='block truncate text-sm font-medium'>
                              {file.file_name}
                            </span>
                            <span className='block text-xs text-muted-foreground'>
                              {formatFileSize(file.size_bytes)}
                            </span>
                          </span>
                          <a
                            href={
                              file.download_url ||
                              (editing ? getEntitlementFileDownloadUrl(editing.id, file.id) : '#')
                            }
                            download={file.file_name}
                            aria-label={`${t('pages.entitlements.downloadFile')}: ${file.file_name}`}
                            className='rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground'
                          >
                            <Icons.download className='size-4' />
                          </a>
                          <button
                            type='button'
                            className='rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground'
                            aria-label={t('pages.entitlements.removeFile')}
                            disabled={saving}
                            onClick={() => removeExistingFile(file)}
                          >
                            <Icons.close className='size-4' />
                          </button>
                        </li>
                      );
                    })}
                    {files.map((file, index) => {
                      const FileIcon = getFileIcon(file);
                      return (
                        <li
                          key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                          className='flex items-center gap-3 rounded-md border px-2 py-2'
                        >
                          <span className='flex size-10 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground'>
                            <FileIcon className='size-5' />
                          </span>
                          <span className='min-w-0 flex-1'>
                            <span className='block truncate text-sm font-medium'>{file.name}</span>
                            <span className='block text-xs text-muted-foreground'>
                              {formatFileSize(file.size)}
                              {fileUploadStates[index]?.status === 'uploading' &&
                                ` · ${t('pages.entitlements.uploadInProgress')} ${fileUploadStates[index].progress}%`}
                              {fileUploadStates[index]?.status === 'complete' &&
                                ` · ${t('pages.entitlements.uploadComplete')}`}
                              {fileUploadStates[index]?.status === 'pending' &&
                                ` · ${t('pages.entitlements.uploadWaiting')}`}
                            </span>
                            {fileUploadStates[index]?.status === 'uploading' && (
                              <span className='mt-1 block h-1.5 overflow-hidden rounded-full bg-muted'>
                                <span
                                  className='block h-full rounded-full bg-primary transition-[width]'
                                  style={{ width: `${fileUploadStates[index].progress}%` }}
                                />
                              </span>
                            )}
                          </span>
                          <button
                            type='button'
                            className='rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground'
                            aria-label={t('pages.entitlements.removeFile')}
                            disabled={saving}
                            onClick={() =>
                              setFiles((current) =>
                                current.filter((_, fileIndex) => fileIndex !== index)
                              )
                            }
                          >
                            <Icons.close className='size-4' />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {existingFiles.length + files.length < maxEntitlementFiles && !saving && (
                    <label
                      htmlFor='entitlement-files-upload'
                      className='mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-md bg-muted px-3 py-2 text-xs font-medium hover:bg-muted/80'
                    >
                      <Icons.upload className='size-4' />
                      {t('pages.entitlements.addMore')}
                    </label>
                  )}
                </div>
              )}
              <span className='mt-1 block text-xs text-muted-foreground'>
                {t('pages.entitlements.filesHint')}
              </span>
              {filesError && (
                <p className='text-sm text-destructive'>{t('pages.entitlements.fileRequired')}</p>
              )}
            </div>
            <FormField label={t('pages.entitlements.externalLink')}>
              <Input
                type='url'
                value={externalDownloadUrl}
                onChange={(event) => {
                  setExternalDownloadUrl(event.target.value);
                  if (externalUrlError) setExternalUrlError(false);
                }}
                placeholder='https://www.example.com/product.zip'
                aria-invalid={externalUrlError}
              />
              <p className='mt-1 text-xs text-muted-foreground'>{localizedExternalLinkHint}</p>
              {externalUrlError && (
                <p className='mt-1 text-sm text-destructive'>{localizedExternalLinkInvalid}</p>
              )}
            </FormField>
            <FormField label={t('pages.entitlements.instructions')}>
              <Textarea
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder={t('localizedMisc.downloadExample')}
              />
            </FormField>
          </div>
          <SheetFooter className='border-t px-6 py-4 sm:flex-row'>
            <Button variant='secondary' className='flex-1' onClick={closeSheet}>
              {t('pages.entitlements.close')}
            </Button>
            <Button
              className='flex-1'
              disabled={saving || filesLoading}
              onClick={() => void saveEntitlement('digital_files')}
            >
              {saving && files.length > 0
                ? `${t('pages.entitlements.uploadInProgress')} ${uploadProgress}%`
                : editing
                  ? t('pages.entitlements.saveChanges')
                  : t('pages.entitlements.create')}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={sheet === 'license_key'} onOpenChange={(open) => !open && closeSheet()}>
        <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:max-w-lg'>
          <SheetHeader className='border-b px-6 py-6'>
            <SheetTitle>
              {t(
                editing ? 'pages.entitlements.editLicenseKey' : 'pages.entitlements.newLicenseKey'
              )}
            </SheetTitle>
            <SheetDescription>{t('pages.entitlements.licenseKeysDescription')}</SheetDescription>
          </SheetHeader>
          <div className='space-y-7 px-6 py-8'>
            <FormField
              label={t('pages.entitlements.name')}
              required
              error={nameError ? t('pages.entitlements.nameRequired') : undefined}
            >
              <Input
                aria-invalid={nameError}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (event.target.value.trim()) setNameError(false);
                }}
                placeholder={t('localizedMisc.licenseExample')}
              />
            </FormField>
            <FormField label={t('pages.entitlements.fulfillmentMode')}>
              <Select
                value={fulfillmentMode}
                onValueChange={(value) =>
                  setFulfillmentMode(value === 'manual' ? 'manual' : 'auto')
                }
              >
                <SelectTrigger className='h-10 w-full'>
                  <SelectValue>
                    {fulfillmentMode === 'manual'
                      ? t('pages.entitlements.manual')
                      : t('pages.entitlements.automatic')}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className='min-w-(--anchor-width)'>
                  <SelectItem value='auto' className='py-2'>
                    <span className='flex flex-col gap-0.5 whitespace-normal'>
                      <span>{t('pages.entitlements.automatic')}</span>
                      <span className='text-xs font-normal text-muted-foreground'>
                        {t('pages.entitlements.automaticDescription')}
                      </span>
                    </span>
                  </SelectItem>
                  <SelectItem value='manual' className='py-2'>
                    <span className='flex flex-col gap-0.5 whitespace-normal'>
                      <span>{t('pages.entitlements.manual')}</span>
                      <span className='text-xs font-normal text-muted-foreground'>
                        {t('pages.entitlements.manualDescription')}
                      </span>
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <div className='flex w-full flex-col gap-1.5'>
              <Label className='gap-1'>
                <span>{t('pages.entitlements.licenseLength')}</span>
                <button
                  type='button'
                  aria-label={t('pages.entitlements.licenseLength')}
                  title={t('pages.entitlements.licenseLength')}
                  className='text-muted-foreground'
                >
                  <Icons.info className='size-4' />
                </button>
              </Label>
              <div className='flex w-full items-stretch'>
                <Input
                  className='flex-1 rounded-r-none border-r-0'
                  placeholder={t('pages.entitlements.duration')}
                  type='number'
                  min='1'
                  disabled={noExpiration}
                  value={licenseDuration}
                  onChange={(event) => setLicenseDuration(event.target.value)}
                />
                <Select
                  disabled={noExpiration}
                  value={licensePeriod || null}
                  onValueChange={(value) => setLicensePeriod(value ?? '')}
                >
                  <SelectTrigger className='h-10 w-[160px] rounded-l-none border-l-0'>
                    <SelectValue placeholder={t('pages.entitlements.period')}>
                      {licensePeriod ? t(`pages.entitlements.${licensePeriod}`) : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='days'>{t('pages.entitlements.days')}</SelectItem>
                    <SelectItem value='weeks'>{t('pages.entitlements.weeks')}</SelectItem>
                    <SelectItem value='months'>{t('pages.entitlements.months')}</SelectItem>
                    <SelectItem value='years'>{t('pages.entitlements.years')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className='mt-1 flex items-center gap-1'>
                <Checkbox
                  id='no-expiration'
                  checked={noExpiration}
                  onCheckedChange={(checked) => {
                    const next = checked === true;
                    setNoExpiration(next);
                    if (next) {
                      setLicenseDuration('');
                      setLicensePeriod('');
                    }
                  }}
                />
                <Label htmlFor='no-expiration' className='pl-1 text-sm text-muted-foreground'>
                  {t('pages.entitlements.noExpiration')}
                </Label>
              </div>
            </div>
            {licenseConfigError && !noExpiration && (!licenseDuration || !licensePeriod) && (
              <p className='text-sm text-destructive'>
                {t('pages.entitlements.licenseConfigurationRequired')}
              </p>
            )}
            <FormField
              label={t('pages.entitlements.activationsLimit')}
              required
              error={
                licenseConfigError &&
                !unlimitedActivations &&
                (!activationLimit || !/^\d+$/.test(activationLimit) || Number(activationLimit) < 1)
                  ? t('pages.entitlements.activationLimitRequired')
                  : undefined
              }
            >
              <Input
                type='number'
                min='1'
                disabled={unlimitedActivations}
                value={unlimitedActivations ? '' : activationLimit}
                onChange={(event) => setActivationLimit(event.target.value)}
                placeholder='e.g. 3'
              />
            </FormField>
            <div className='flex items-center gap-1'>
              <Checkbox
                id='unlimited-activations'
                checked={unlimitedActivations}
                onCheckedChange={(checked) => {
                  const next = checked === true;
                  setUnlimitedActivations(next);
                  if (next) setActivationLimit('');
                  else if (!activationLimit) setActivationLimit('1');
                }}
              />
              <Label htmlFor='unlimited-activations' className='pl-1 text-sm text-muted-foreground'>
                {t('pages.entitlements.unlimited')}
              </Label>
            </div>
            <FormField label={t('pages.entitlements.activationMessage')}>
              <Textarea
                value={activationMessage}
                onChange={(event) => setActivationMessage(event.target.value)}
                placeholder={t('pages.entitlements.activationMessagePlaceholder')}
              />
            </FormField>
          </div>
          <SheetFooter className='border-t px-6 py-5 sm:flex-row'>
            <Button variant='secondary' className='flex-1' onClick={closeSheet}>
              {t('pages.entitlements.close')}
            </Button>
            <Button
              className='flex-1'
              disabled={saving}
              onClick={() => void saveEntitlement('license_key')}
            >
              {editing ? t('pages.entitlements.saveChanges') : t('pages.entitlements.create')}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={sheet === 'feature_flag'} onOpenChange={(open) => !open && closeSheet()}>
        <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:max-w-lg'>
          <SheetHeader className='border-b px-6 py-6'>
            <SheetTitle>
              {t(
                editing ? 'pages.entitlements.editFeatureFlag' : 'pages.entitlements.newFeatureFlag'
              )}
            </SheetTitle>
            <SheetDescription>{t('pages.entitlements.featureFlagsDescription')}</SheetDescription>
          </SheetHeader>
          <div className='space-y-7 px-6 py-8'>
            <FormField
              label={t('pages.entitlements.displayName')}
              hint={t('pages.entitlements.displayNameHint')}
              required
              error={nameError ? t('pages.entitlements.nameRequired') : undefined}
            >
              <Input
                aria-invalid={nameError}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (event.target.value.trim()) setNameError(false);
                }}
                placeholder={t('localizedMisc.accessExample')}
              />
            </FormField>
            <FormField
              label={t('pages.entitlements.featureId')}
              required
              error={featureIdError ? t('pages.entitlements.featureIdRequired') : undefined}
            >
              <Input
                aria-invalid={featureIdError}
                value={featureId}
                onChange={(event) => {
                  setFeatureId(event.target.value);
                  if (event.target.value.trim()) setFeatureIdError(false);
                }}
                placeholder={t('localizedMisc.accessKeyExample')}
              />
            </FormField>
            <FormField
              label={t('pages.entitlements.descriptionLabel')}
              hint={t('pages.entitlements.descriptionHint')}
              required
              error={descriptionError ? t('pages.entitlements.descriptionRequired') : undefined}
            >
              <Textarea
                aria-invalid={descriptionError}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  if (event.target.value.trim()) setDescriptionError(false);
                }}
                placeholder={t('localizedMisc.accessDescriptionExample')}
              />
            </FormField>
            <div className='flex items-start justify-between gap-4'>
              <div className='space-y-1'>
                <Label htmlFor='feature-metadata'>{t('pages.entitlements.metadata')}</Label>
                <p className='text-sm text-muted-foreground'>
                  {t('pages.entitlements.metadataHint')}
                </p>
              </div>
              <Switch
                id='feature-metadata'
                aria-label={t('pages.entitlements.metadata')}
                checked={metadataEnabled}
                onCheckedChange={(checked) => {
                  const next = checked === true;
                  setMetadataEnabled(next);
                  if (next && metadataEntries.length === 0)
                    setMetadataEntries([{ key: '', value: '' }]);
                  if (!next) setMetadataError(false);
                }}
              />
            </div>
            {metadataEnabled && (
              <div className='space-y-4'>
                <div className='grid grid-cols-[1fr_1fr_44px] gap-3'>
                  <Label>{t('pages.entitlements.metadataKey')}</Label>
                  <Label>{t('pages.entitlements.metadataValue')}</Label>
                  <span aria-hidden='true' />
                </div>
                {metadataEntries.map((entry, index) => (
                  <div key={index} className='grid grid-cols-[1fr_1fr_44px] items-end gap-3'>
                    <Input
                      aria-label={t('pages.entitlements.metadataKey')}
                      aria-invalid={metadataError && !entry.key.trim()}
                      value={entry.key}
                      onChange={(event) =>
                        setMetadataEntries((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, key: event.target.value } : item
                          )
                        )
                      }
                      placeholder={t('localizedMisc.limitExample')}
                    />
                    <Input
                      aria-label={t('pages.entitlements.metadataValue')}
                      aria-invalid={metadataError && !entry.value.trim()}
                      value={entry.value}
                      onChange={(event) =>
                        setMetadataEntries((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, value: event.target.value } : item
                          )
                        )
                      }
                      placeholder='e.g. 10000'
                    />
                    <Button
                      type='button'
                      variant='secondary'
                      size='icon'
                      aria-label={t('pages.entitlements.removeEntry')}
                      onClick={() =>
                        setMetadataEntries((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index)
                        )
                      }
                    >
                      <Icons.trash className='size-4' />
                    </Button>
                  </div>
                ))}
                <Button
                  type='button'
                  variant='secondary'
                  size='sm'
                  onClick={() =>
                    setMetadataEntries((current) => [...current, { key: '', value: '' }])
                  }
                >
                  <Icons.add className='size-4' />
                  {t('pages.entitlements.addEntry')}
                </Button>
              </div>
            )}
          </div>
          <SheetFooter className='border-t px-6 py-5 sm:flex-row'>
            <Button variant='secondary' className='flex-1' onClick={closeSheet}>
              {t('pages.entitlements.close')}
            </Button>
            <Button
              className='flex-1'
              disabled={saving}
              onClick={() => void saveEntitlement('feature_flag')}
            >
              {editing ? t('pages.entitlements.saveChanges') : t('pages.entitlements.confirm')}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function EntitlementsLoadingSkeleton() {
  return (
    <div role='status' aria-label='Loading entitlements' className='space-y-4'>
      <div className='space-y-2'>
        <Skeleton className='h-7 w-40' />
        <Skeleton className='h-4 w-80 max-w-full' />
      </div>
      <div className='grid min-h-[calc(100vh-10rem)] grid-cols-1 gap-5 lg:grid-cols-[360px_minmax(0,1fr)]'>
        <section className='flex min-h-[620px] flex-col overflow-hidden rounded-xl border bg-background'>
          <div className='flex items-center justify-between border-b px-3 py-3'>
            <Skeleton className='h-4 w-28' />
            <Skeleton className='size-8 rounded-md' />
          </div>
          <div className='flex-1 space-y-3 overflow-hidden p-3'>
            {[0, 1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className='flex h-[68px] items-center gap-3 rounded-lg border px-3 py-3'
              >
                <Skeleton className='size-10 shrink-0 rounded-lg' />
                <div className='min-w-0 flex-1 space-y-2'>
                  <Skeleton className='h-4 w-3/5' />
                  <Skeleton className='h-3 w-2/5' />
                </div>
                <Skeleton className='h-6 w-14 rounded-md' />
              </div>
            ))}
          </div>
        </section>
        <section className='min-h-[620px] rounded-xl border bg-background p-8'>
          <div className='space-y-7'>
            <div className='flex items-start justify-between gap-4'>
              <div className='flex items-center gap-3'>
                <Skeleton className='size-10 rounded-lg' />
                <div className='space-y-2'>
                  <Skeleton className='h-5 w-40' />
                  <Skeleton className='h-3 w-56' />
                </div>
              </div>
              <div className='flex gap-2'>
                <Skeleton className='h-9 w-20 rounded-md' />
                <Skeleton className='size-9 rounded-md' />
              </div>
            </div>
            <div className='space-y-3'>
              <Skeleton className='h-4 w-20' />
              <div className='rounded-xl border p-5'>
                <Skeleton className='h-4 w-28' />
                <Skeleton className='mt-2 h-8 w-12' />
              </div>
            </div>
            <div className='space-y-3'>
              <div className='flex items-center justify-between gap-3'>
                <Skeleton className='h-4 w-24' />
                <div className='flex gap-2'>
                  <Skeleton className='h-9 w-52 rounded-md' />
                  <Skeleton className='h-9 w-28 rounded-md' />
                </div>
              </div>
              <div className='overflow-hidden rounded-xl border'>
                <Skeleton className='h-10 w-full rounded-none' />
                <div className='p-4'>
                  <Skeleton className='h-6 w-full' />
                </div>
              </div>
            </div>
          </div>
        </section>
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
  hint?: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className='space-y-2'>
      <Label>
        {label}
        {required && <span className='text-destructive'> *</span>}
      </Label>
      {hint && <p className='text-sm text-muted-foreground'>{hint}</p>}
      {children}
      {error && <p className='text-sm text-destructive'>{error}</p>}
    </div>
  );
}
