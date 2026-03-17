import { useState, useEffect } from "react";
import { Upload, Search, Download, Loader2, Users, Building, Globe, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";

export function PurchaseManagersSection({ productName, sessionId }) {
  const [dbStatus, setDbStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  
  // Industry mapping from AI
  const [industryMapping, setIndustryMapping] = useState(null);
  const [mappingLoading, setMappingLoading] = useState(false);
  
  // Search results
  const [summary, setSummary] = useState(null);
  const [leads, setLeads] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  
  // Filters
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [selectedCountries, setSelectedCountries] = useState([]);
  const [keywordFilter, setKeywordFilter] = useState("");

  // Check database status on mount
  useEffect(() => {
    checkDatabaseStatus();
  }, []);

  const checkDatabaseStatus = async () => {
    try {
      const response = await api.get("/purchase-managers/status");
      setDbStatus(response.data);
    } catch (error) {
      setDbStatus({ total_records: 0 });
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.xlsx')) {
      toast.error("Please upload a CSV or Excel file");
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const CHUNK_SIZE = 1024 * 1024; // 1MB chunks
      const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
      
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);
        
        // Convert to base64
        const base64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result.split(',')[1]);
          reader.readAsDataURL(chunk);
        });
        
        await api.post("/purchase-managers/upload-chunk", {
          chunk_index: i,
          total_chunks: totalChunks,
          file_name: file.name,
          chunk_data: base64
        });
        
        setUploadProgress(Math.round(((i + 1) / totalChunks) * 100));
      }
      
      toast.success("File uploaded! Processing...");
      
      // Process the file
      const processResponse = await api.post(`/purchase-managers/process-file?file_name=${file.name}`);
      toast.success(processResponse.data.message);
      
      // Refresh status
      await checkDatabaseStatus();
      
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const mapProductToIndustries = async () => {
    if (!productName) {
      toast.error("Please generate a product report first");
      return;
    }
    
    setMappingLoading(true);
    try {
      const response = await api.post(`/purchase-managers/map-industries?product_name=${encodeURIComponent(productName)}&session_id=${sessionId || 'pm-map'}`);
      setIndustryMapping(response.data);
      
      // Auto-select high relevance industries
      const highRelevance = response.data.relevant_industries
        ?.filter(i => i.relevance === "High")
        .map(i => i.industry) || [];
      setSelectedIndustries(highRelevance);
      
      toast.success("Industries mapped! Click 'Search Leads' to find purchase managers.");
    } catch (error) {
      toast.error("Failed to map industries");
    } finally {
      setMappingLoading(false);
    }
  };

  const searchLeads = async (page = 1) => {
    setSearchLoading(true);
    try {
      // Get summary first
      const summaryResponse = await api.post("/purchase-managers/summary", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || productName,
        page: 1,
        page_size: 50
      });
      setSummary(summaryResponse.data);
      
      // Get paginated results
      const searchResponse = await api.post("/purchase-managers/search", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || productName,
        page: page,
        page_size: 50
      });
      
      setLeads(searchResponse.data.results);
      setTotalPages(searchResponse.data.total_pages);
      setTotalCount(searchResponse.data.total_count);
      setCurrentPage(page);
      
    } catch (error) {
      toast.error("Search failed");
    } finally {
      setSearchLoading(false);
    }
  };

  const exportLeads = async () => {
    try {
      const response = await api.post("/purchase-managers/export", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || productName,
        page: 1,
        page_size: 1000
      });
      
      // Download CSV
      const blob = new Blob([response.data.csv_data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `purchase_managers_${productName.replace(/\s+/g, '_')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success(`Exported ${response.data.record_count} leads`);
    } catch (error) {
      toast.error("Export failed");
    }
  };

  const toggleIndustry = (industry) => {
    setSelectedIndustries(prev => 
      prev.includes(industry) 
        ? prev.filter(i => i !== industry)
        : [...prev, industry]
    );
  };

  const toggleCountry = (country) => {
    setSelectedCountries(prev => 
      prev.includes(country) 
        ? prev.filter(c => c !== country)
        : [...prev, country]
    );
  };

  return (
    <div className="space-y-6">
      {/* Database Status & Upload */}
      <div className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-indigo-900">Purchase Managers Database</h3>
            <p className="text-sm text-indigo-700">
              {dbStatus?.total_records > 0 
                ? `${dbStatus.total_records.toLocaleString()} records • ${dbStatus.unique_industries} industries • ${dbStatus.unique_countries} countries`
                : "No data uploaded yet"
              }
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="file-upload" className="cursor-pointer">
              <div className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading..." : "Upload CSV"}
              </div>
              <Input 
                id="file-upload"
                type="file" 
                accept=".csv,.xlsx"
                onChange={handleFileUpload}
                className="hidden"
                disabled={uploading}
              />
            </Label>
          </div>
        </div>
        
        {uploading && (
          <div className="mt-4">
            <Progress value={uploadProgress} className="h-2" />
            <p className="text-xs text-indigo-600 mt-1">{uploadProgress}% uploaded</p>
          </div>
        )}
      </div>

      {/* Step 1: Map Product to Industries */}
      {dbStatus?.total_records > 0 && (
        <Card className="border-blue-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">1</div>
              Map Product to Industries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 mb-4">
              AI will identify which industries are most likely to purchase <strong>{productName || "your product"}</strong>.
            </p>
            
            <Button 
              onClick={mapProductToIndustries}
              disabled={mappingLoading || !productName}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {mappingLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Mapping...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-4 w-4" />
                  Analyze Industries
                </>
              )}
            </Button>
            
            {industryMapping && (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-700 mb-2">Relevant Industries (click to select/deselect):</p>
                  <div className="flex flex-wrap gap-2">
                    {industryMapping.relevant_industries?.map((ind, idx) => (
                      <button
                        key={idx}
                        onClick={() => toggleIndustry(ind.industry)}
                        className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                          selectedIndustries.includes(ind.industry)
                            ? "bg-blue-600 text-white"
                            : ind.relevance === "High" 
                              ? "bg-blue-100 text-blue-700 hover:bg-blue-200"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                        title={ind.use_case}
                      >
                        {ind.industry}
                        {ind.relevance === "High" && !selectedIndustries.includes(ind.industry) && (
                          <span className="ml-1 text-xs">★</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-slate-700 mb-2">Search Keywords:</p>
                  <div className="flex flex-wrap gap-2">
                    {industryMapping.keywords?.map((kw, idx) => (
                      <span key={idx} className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 2: Search & Results */}
      {industryMapping && (
        <Card className="border-green-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center text-sm font-bold">2</div>
              Search Purchase Managers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <Label className="text-xs text-slate-600">Filter by Country</Label>
                <div className="flex flex-wrap gap-1 mt-1 max-h-20 overflow-y-auto">
                  {dbStatus?.countries?.slice(0, 15).map((country, idx) => (
                    <button
                      key={idx}
                      onClick={() => toggleCountry(country)}
                      className={`px-2 py-0.5 rounded text-xs transition ${
                        selectedCountries.includes(country)
                          ? "bg-green-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {country}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs text-slate-600">Additional Keywords</Label>
                <Input
                  value={keywordFilter}
                  onChange={(e) => setKeywordFilter(e.target.value)}
                  placeholder="e.g., organic, bulk"
                  className="mt-1"
                />
              </div>
              <div className="flex items-end gap-2">
                <Button 
                  onClick={() => searchLeads(1)}
                  disabled={searchLoading}
                  className="bg-green-600 hover:bg-green-700 flex-1"
                >
                  {searchLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Search className="mr-2 h-4 w-4" />
                      Search Leads
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Summary */}
            {summary && (
              <div className="mb-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="p-3 bg-blue-50 rounded-lg text-center">
                    <Users className="h-6 w-6 mx-auto text-blue-600 mb-1" />
                    <p className="text-2xl font-bold text-blue-700">{summary.total_leads?.toLocaleString()}</p>
                    <p className="text-xs text-blue-600">Decision Makers</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg text-center">
                    <Building className="h-6 w-6 mx-auto text-green-600 mb-1" />
                    <p className="text-2xl font-bold text-green-700">{summary.total_companies?.toLocaleString()}</p>
                    <p className="text-xs text-green-600">Companies</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg text-center">
                    <Filter className="h-6 w-6 mx-auto text-purple-600 mb-1" />
                    <p className="text-2xl font-bold text-purple-700">{summary.industries_count}</p>
                    <p className="text-xs text-purple-600">Industries</p>
                  </div>
                  <div className="p-3 bg-orange-50 rounded-lg text-center">
                    <Globe className="h-6 w-6 mx-auto text-orange-600 mb-1" />
                    <p className="text-2xl font-bold text-orange-700">{summary.countries_count}</p>
                    <p className="text-xs text-orange-600">Countries</p>
                  </div>
                </div>

                {/* Summary Table */}
                <div className="overflow-x-auto max-h-48">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100 sticky top-0">
                      <tr>
                        <th className="py-2 px-3 text-left">Industry</th>
                        <th className="py-2 px-3 text-left">Country</th>
                        <th className="py-2 px-3 text-right">Companies</th>
                        <th className="py-2 px-3 text-right">Decision Makers</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.summary?.slice(0, 20).map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-2 px-3 font-medium">{row.industry || "N/A"}</td>
                          <td className="py-2 px-3">{row.country || "N/A"}</td>
                          <td className="py-2 px-3 text-right">{row.company_count}</td>
                          <td className="py-2 px-3 text-right font-semibold text-blue-600">{row.decision_maker_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Leads Table */}
            {leads.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-slate-800">
                    Purchase Manager Leads ({totalCount.toLocaleString()} total)
                  </h4>
                  <Button 
                    onClick={exportLeads}
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </Button>
                </div>

                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-100">
                      <tr>
                        <th className="py-2 px-3 text-left">Name</th>
                        <th className="py-2 px-3 text-left">Title</th>
                        <th className="py-2 px-3 text-left">Company</th>
                        <th className="py-2 px-3 text-left">Industry</th>
                        <th className="py-2 px-3 text-left">Country</th>
                        <th className="py-2 px-3 text-left">Email</th>
                        <th className="py-2 px-3 text-left">LinkedIn</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.map((lead, idx) => (
                        <tr key={idx} className="border-b border-slate-100 hover:bg-blue-50">
                          <td className="py-2 px-3 font-medium">
                            {lead.first_name} {lead.last_name}
                          </td>
                          <td className="py-2 px-3 text-xs">{lead.title}</td>
                          <td className="py-2 px-3">
                            <div className="font-medium">{lead.company}</div>
                            {lead.employees && (
                              <span className="text-xs text-slate-500">{lead.employees} employees</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-xs">{lead.industry}</td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 bg-slate-100 rounded text-xs">
                              {lead.country}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            {lead.email && (
                              <a href={`mailto:${lead.email}`} className="text-blue-600 hover:underline text-xs">
                                {lead.email}
                              </a>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            {lead.linkedin_url && (
                              <a href={lead.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs">
                                Profile
                              </a>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <p className="text-sm text-slate-600">
                      Page {currentPage} of {totalPages}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => searchLeads(currentPage - 1)}
                        disabled={currentPage === 1 || searchLoading}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => searchLeads(currentPage + 1)}
                        disabled={currentPage === totalPages || searchLoading}
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {dbStatus?.total_records === 0 && (
        <div className="text-center py-12 text-slate-500">
          <Users className="h-12 w-12 mx-auto mb-4 text-slate-300" />
          <p className="text-lg mb-2">No Purchase Managers Data</p>
          <p className="text-sm">Upload your CSV/Excel file to start searching for leads</p>
        </div>
      )}
    </div>
  );
}

export default PurchaseManagersSection;
