'use client';

import { rankApplicantShortlist } from '@/ai/flows/rank-applicant-shortlist';
import { extractResumeKeywords, ExtractResumeKeywordsOutput } from '@/ai/flows/resume-keyword-extraction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { sampleApplicants } from '@/lib/sample-data';
import type { Applicant, RankedApplicant, Weights } from '@/lib/types';
import { Download, FileUp, Loader2, Search, Sparkles, Trash2, Users } from 'lucide-react';
import React, { useCallback, useMemo, useState, useTransition } from 'react';

const initialWeights: Weights = {
  skillWeight: 0.4,
  experienceWeight: 0.3,
  educationWeight: 0.2,
  certificationWeight: 0.1,
  testScoreWeight: 0.0,
};

function BadgeList({ items, limit = 3 }: { items: string; limit?: number }) {
  if (!items) return <span className="text-muted-foreground">-</span>;
  const itemList = items.split(',').filter(item => item.trim() !== '');
  const visibleItems = itemList.slice(0, limit);
  const hiddenItemsCount = itemList.length - visibleItems.length;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {visibleItems.map((item, i) => (
        <Badge key={i} variant="secondary" className="font-normal whitespace-nowrap">
          {item}
        </Badge>
      ))}
      {hiddenItemsCount > 0 && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Badge variant="outline" className="font-normal cursor-help">
                +{hiddenItemsCount}
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">{itemList.slice(limit).join(', ')}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}

function ApplicantsTable({ applicants }: { applicants: Applicant[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Experience</TableHead>
          <TableHead>Education</TableHead>
          <TableHead className="hidden md:table-cell">Skills</TableHead>
          <TableHead className="hidden lg:table-cell">Certifications</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {applicants.map((applicant) => (
          <TableRow key={applicant.id}>
            <TableCell className="font-medium">{applicant.name}</TableCell>
            <TableCell>{applicant.experienceYears} yrs</TableCell>
            <TableCell>{applicant.educationLevel}</TableCell>
            <TableCell className="hidden md:table-cell max-w-xs"><BadgeList items={applicant.skills} /></TableCell>
            <TableCell className="hidden lg:table-cell max-w-xs"><BadgeList items={applicant.certifications} /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RankedApplicantsTable({ 
  rankedApplicants, 
  isAnonymized 
}: { 
  rankedApplicants: RankedApplicant[], 
  isAnonymized: boolean 
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-20 text-center">Rank</TableHead>
          <TableHead>{isAnonymized ? 'Applicant ID' : 'Name'}</TableHead>
          <TableHead>Reasoning</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rankedApplicants.map((item) => (
          <TableRow key={item.applicantId}>
            <TableCell>
              <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
                {item.rank}
              </div>
            </TableCell>
            <TableCell className="font-medium">
              {isAnonymized ? item.applicantId : item.applicantData.name}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">{item.reasoning}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function ApplicantRanking() {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [weights, setWeights] = useState<Weights>(initialWeights);
  const [rankedShortlist, setRankedShortlist] = useState<RankedApplicant[]>([]);
  
  const [isAnonymized, setIsAnonymized] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleWeightChange = (name: keyof Weights, value: number) => {
    setWeights((prev) => ({ ...prev, [name]: value }));
  };

  const handleRankApplicants = useCallback(() => {
    if (applicants.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Applicants',
        description: 'Please load or add applicants before ranking.',
      });
      return;
    }

    startTransition(async () => {
      try {
        const result = await rankApplicantShortlist({
          applicants,
          ...weights,
        });
        
        const mergedResult = result.map(rankedItem => ({
          ...rankedItem,
          applicantData: applicants.find(a => a.id === rankedItem.applicantId)!
        })).sort((a, b) => a.rank - b.rank);

        setRankedShortlist(mergedResult);
        toast({
          title: 'Ranking Complete',
          description: `Successfully ranked ${result.length} applicants.`,
        });
      } catch (error) {
        console.error('Ranking error:', error);
        toast({
          variant: 'destructive',
          title: 'Ranking Failed',
          description: 'An error occurred while ranking applicants.',
        });
      }
    });
  }, [applicants, weights, toast]);

  const filteredResults = useMemo(() => {
    if (!searchTerm) return rankedShortlist;
    return rankedShortlist.filter(item => {
      const searchableText = [
        isAnonymized ? item.applicantId : item.applicantData.name,
        item.reasoning,
        item.applicantData.skills,
        item.applicantData.educationLevel,
      ].join(' ').toLowerCase();
      return searchableText.includes(searchTerm.toLowerCase());
    });
  }, [searchTerm, rankedShortlist, isAnonymized]);

  const handleExport = useCallback(() => {
    const dataToExport = filteredResults;
    if (dataToExport.length === 0) return;

    const headers = isAnonymized 
      ? ['Rank', 'Applicant ID', 'Reasoning'] 
      : ['Rank', 'Name', 'Experience', 'Education', 'Skills', 'Certifications', 'Reasoning'];

    const rows = dataToExport.map(item => {
      const { applicantData } = item;
      return isAnonymized 
        ? [item.rank, item.applicantId, `"${item.reasoning}"`]
        : [item.rank, applicantData.name, applicantData.experienceYears, applicantData.educationLevel, `"${applicantData.skills}"`, `"${applicantData.certifications}"`, `"${item.reasoning}"`];
    });

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'ranked_shortlist.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredResults, isAnonymized]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users />
              <span>Applicants Pool</span>
            </CardTitle>
            <CardDescription>
              Manage the list of applicants to be ranked. You can load sample data to get started.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {applicants.length > 0 ? (
              <ApplicantsTable applicants={applicants} />
            ) : (
              <div className="text-center text-muted-foreground py-12 flex flex-col items-center gap-4">
                <Users className="size-12 text-muted-foreground/50" />
                <p>No applicants loaded.</p>
                <Button variant="secondary" onClick={() => setApplicants(sampleApplicants)}>Load Sample Applicants</Button>
              </div>
            )}
          </CardContent>
          {applicants.length > 0 && (
            <CardFooter className="gap-2">
              <Button onClick={() => setApplicants(sampleApplicants)}>Load Sample Data</Button>
              <Button variant="ghost" onClick={() => setApplicants([])}><Trash2 className="mr-2" /> Clear All</Button>
            </CardFooter>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ranked Shortlist</CardTitle>
            <CardDescription>Review the ranked applicants based on the configured weights. Results can be searched and exported.</CardDescription>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <div className="relative flex-1 md:grow-0">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search shortlist..."
                  className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[320px]"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  disabled={rankedShortlist.length === 0}
                />
              </div>
              <div className="flex items-center space-x-2 ml-auto">
                <Switch id="anonymize-mode" checked={isAnonymized} onCheckedChange={setIsAnonymized} disabled={rankedShortlist.length === 0} />
                <Label htmlFor="anonymize-mode">Anonymize</Label>
              </div>
              <Button variant="outline" onClick={handleExport} disabled={rankedShortlist.length === 0}><Download className="mr-2" /> Export CSV</Button>
            </div>
          </CardHeader>
          <CardContent>
            {rankedShortlist.length > 0 ? (
              <RankedApplicantsTable rankedApplicants={filteredResults} isAnonymized={isAnonymized} />
            ) : (
              <div className="text-center text-muted-foreground py-12">
                <p>No ranked applicants yet. Configure weights and click "Rank Applicants".</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-1 space-y-6">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle>Configure Ranking Weights</CardTitle>
            <CardDescription>Adjust the importance of each criterion. The total does not need to equal 100%.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>Skill Match ({(weights.skillWeight * 100).toFixed(0)}%)</Label>
              <Slider value={[weights.skillWeight]} onValueChange={([v]) => handleWeightChange('skillWeight', v)} max={1} step={0.05} />
            </div>
            <div className="space-y-2">
              <Label>Experience ({(weights.experienceWeight * 100).toFixed(0)}%)</Label>
              <Slider value={[weights.experienceWeight]} onValueChange={([v]) => handleWeightChange('experienceWeight', v)} max={1} step={0.05} />
            </div>
            <div className="space-y-2">
              <Label>Education ({(weights.educationWeight * 100).toFixed(0)}%)</Label>
              <Slider value={[weights.educationWeight]} onValueChange={([v]) => handleWeightChange('educationWeight', v)} max={1} step={0.05} />
            </div>
            <div className="space-y-2">
              <Label>Certifications ({(weights.certificationWeight * 100).toFixed(0)}%)</Label>
              <Slider value={[weights.certificationWeight]} onValueChange={([v]) => handleWeightChange('certificationWeight', v)} max={1} step={0.05} />
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" onClick={handleRankApplicants} disabled={isPending || applicants.length === 0}>
              {isPending ? <Loader2 className="animate-spin" /> : <Sparkles className="mr-2" />}
              Rank Applicants
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

function ResumeParser() {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [extractedData, setExtractedData] = useState<ExtractResumeKeywordsOutput | null>(null);
  const [fileName, setFileName] = useState('');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setExtractedData(null);

      startTransition(() => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const dataUri = e.target?.result as string;
          if (dataUri) {
            try {
              const result = await extractResumeKeywords({ resumeDataUri: dataUri });
              setExtractedData(result);
              toast({
                title: 'Parsing Complete',
                description: 'Successfully extracted keywords from the resume.',
              });
            } catch (error) {
              console.error('Parsing error:', error);
              toast({
                variant: 'destructive',
                title: 'Parsing Failed',
                description: 'Could not extract keywords from the provided file.',
              });
              setFileName('');
            }
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  return (
    <Card className="max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>AI Resume Parser</CardTitle>
        <CardDescription>Upload a resume (PDF, DOCX) to automatically extract skills, experience, and education into structured data.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <label htmlFor="resume-upload" className="block cursor-pointer border-2 border-dashed border-muted rounded-lg p-8 text-center hover:border-primary transition-colors">
          <div className="flex flex-col items-center gap-2">
            <FileUp className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-2 font-semibold text-foreground">{fileName || "Upload a resume"}</p>
            <p className="text-sm text-muted-foreground">Drag & drop or click to upload (PDF, DOCX)</p>
          </div>
          <Input id="resume-upload" type="file" className="sr-only" onChange={handleFileChange} accept=".pdf,.doc,.docx" disabled={isPending} />
        </label>
        
        {(isPending || extractedData) && (
          <div className="space-y-6 pt-4">
            <h3 className="text-lg font-semibold">Extracted Information</h3>
            {isPending ? (
              <div className="space-y-4">
                  <div className="space-y-2">
                      <Skeleton className="h-5 w-24" />
                      <div className="flex flex-wrap gap-2">
                          <Skeleton className="h-6 w-20 rounded-full" />
                          <Skeleton className="h-6 w-24 rounded-full" />
                          <Skeleton className="h-6 w-16 rounded-full" />
                      </div>
                  </div>
                  <div className="space-y-2">
                      <Skeleton className="h-5 w-32" />
                      <div className="space-y-2">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-5/6" />
                      </div>
                  </div>
                  <div className="space-y-2">
                      <Skeleton className="h-5 w-28" />
                      <div className="space-y-2">
                          <Skeleton className="h-4 w-4/5" />
                      </div>
                  </div>
              </div>
            ) : extractedData && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-semibold">Skills</h4>
                  <div className="flex flex-wrap gap-2">
                    {extractedData.skills.length > 0 ? extractedData.skills.map((skill, i) => (
                      <Badge key={i} variant="secondary">{skill}</Badge>
                    )) : <p className="text-sm text-muted-foreground">No skills extracted.</p>}
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Experience</h4>
                  {extractedData.experience.length > 0 ? (
                    <ul className="list-disc list-inside text-muted-foreground text-sm space-y-1">
                      {extractedData.experience.map((exp, i) => <li key={i}>{exp}</li>)}
                    </ul>
                  ) : <p className="text-sm text-muted-foreground">No experience extracted.</p>}
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold">Education</h4>
                  {extractedData.education.length > 0 ? (
                    <ul className="list-disc list-inside text-muted-foreground text-sm space-y-1">
                      {extractedData.education.map((edu, i) => <li key={i}>{edu}</li>)}
                    </ul>
                  ) : <p className="text-sm text-muted-foreground">No education extracted.</p>}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}


export function Dashboard() {
  return (
    <Tabs defaultValue="ranking" className="w-full">
      <TabsList className="grid w-full grid-cols-2 max-w-sm mx-auto">
        <TabsTrigger value="ranking">Applicant Ranking</TabsTrigger>
        <TabsTrigger value="parser">Resume Parser</TabsTrigger>
      </TabsList>
      <TabsContent value="ranking" className="mt-8">
        <ApplicantRanking />
      </TabsContent>
      <TabsContent value="parser" className="mt-8">
        <ResumeParser />
      </TabsContent>
    </Tabs>
  );
}
