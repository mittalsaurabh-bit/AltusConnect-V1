import { useState, useEffect } from "react";
import { Search, Download, Loader2, Users, Building, Globe, Filter, ChevronLeft, ChevronRight, Sparkles, Database, TrendingUp, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function PurchaseManagersSection({ productName, sessionId }) {
  const [dbStatus, setDbStatus] = useState(null);
  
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
        keywords: keywordFilter || null,
        page: 1,
        page_size: 50
      });
      setSummary(summaryResponse.data);
      
      // Get paginated results
      const searchResponse = await api.post("/purchase-managers/search", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || null,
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

  const clearCountries = () => {
    setSelectedCountries([]);
  };

  // No data state
  if (!dbStatus || dbStatus.total_records === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
          <Database className="h-10 w-10 text-slate-400" />
        </div>
        <h3 className="text-xl font-semibold text-slate-700 mb-2">No Purchase Managers Data</h3>
        <p className="text-slate-500 max-w-md mx-auto">
          The purchase managers database is not yet configured. Please contact the administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Database Stats Header */}
      <div className="bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 rounded-2xl p-6 border border-green-200">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Global Purchase Managers Database</h3>
            <p className="text-sm text-slate-600">Find decision-makers for <span className="font-semibold text-green-700">{productName || "your product"}</span></p>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-green-700">{dbStatus.total_records?.toLocaleString()}</p>
            <p className="text-xs text-slate-600 mt-1">Total Contacts</p>
          </div>
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-emerald-700">{dbStatus.unique_industries}</p>
            <p className="text-xs text-slate-600 mt-1">Industries</p>
          </div>
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-teal-700">{dbStatus.unique_countries}</p>
            <p className="text-xs text-slate-600 mt-1">Countries</p>
          </div>
        </div>
      </div>

      {/* Step 1: Map Product to Industries */}
      {!industryMapping && (
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center">
            <Sparkles className="h-10 w-10 text-green-600" />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 mb-2">Discover Relevant Buyers</h3>
          <p className="text-slate-500 mb-6 max-w-md mx-auto">
            AI will identify industries most likely to purchase <strong>{productName || "your product"}</strong>
          </p>
          <Button 
            onClick={mapProductToIndustries}
            disabled={mappingLoading || !productName}
            className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all"
          >
            {mappingLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Analyzing Industries...
              </>
            ) : (
              <>
                <TrendingUp className="mr-2 h-5 w-5" />
                Find Buyers
              </>
            )}
          </Button>
        </div>
      )}

      {/* Industry Mapping Results - Cleaner UI */}
      {industryMapping && (
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="pt-6">
            {/* Selected Industries Display */}
            {selectedIndustries.length > 0 && (
              <div className="mb-4 pb-4 border-b border-slate-200">
                <h4 className="text-sm font-medium text-slate-700 mb-2">Selected Industries</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedIndustries.map((industry, idx) => (
                    <span 
                      key={idx}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-medium"
                    >
                      {industry}
                      <button
                        onClick={() => toggleIndustry(industry)}
                        className="hover:bg-green-200 rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Filters in Clean Grid Layout */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {/* Industry Dropdown */}
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <Filter className="h-4 w-4 text-green-600" />
                  Industries
                </Label>
                <Select onValueChange={(value) => toggleIndustry(value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select industries..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {industryMapping.relevant_industries?.map((ind, idx) => (
                      <SelectItem key={idx} value={ind.industry}>
                        <div className="flex items-center gap-2">
                          {ind.industry}
                          {ind.relevance === "High" && <span className="text-yellow-500">★</span>}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-slate-500 mt-1">
                  {industryMapping.relevant_industries?.length} relevant industries found
                </p>
              </div>

              {/* Country Dropdown with Selected Display */}
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-green-600" />
                  Country
                </Label>
                <Select onValueChange={(value) => toggleCountry(value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Filter by country..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {dbStatus?.countries?.map((country, idx) => (
                      <SelectItem key={idx} value={country}>
                        {country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedCountries.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedCountries.map((country, idx) => (
                      <span 
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs"
                      >
                        {country}
                        <button onClick={() => toggleCountry(country)} className="hover:bg-blue-200 rounded-full">
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <button 
                      onClick={clearCountries}
                      className="text-xs text-slate-500 hover:text-slate-700 underline"
                    >
                      Clear all
                    </button>
                  </div>
                )}
                {selectedCountries.length === 0 && (
                  <p className="text-xs text-slate-500 mt-1">All countries</p>
                )}
              </div>

              {/* Keywords Input */}
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <Search className="h-4 w-4 text-green-600" />
                  Keywords
                </Label>
                <Input
                  value={keywordFilter}
                  onChange={(e) => setKeywordFilter(e.target.value)}
                  placeholder="e.g., organic, bulk..."
                  className="w-full"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Optional additional keywords
                </p>
              </div>
            </div>

            {/* Search Button - Full Width */}
            <Button 
              onClick={() => searchLeads(1)}
              disabled={searchLoading || selectedIndustries.length === 0}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-6 text-lg font-semibold shadow-md hover:shadow-lg transition-all"
            >
              {searchLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Searching Database...
                </>
              ) : (
                <>
                  <Search className="mr-2 h-6 w-6" />
                  Find Purchase Managers ({selectedIndustries.length > 0 ? selectedIndustries.length + " industries" : "select industries"})
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Summary Results - Cleaner */}
      {summary && (
        <div className="space-y-4">
          {/* Compact Stats - Single Row */}
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
            <div className="grid grid-cols-4 gap-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-green-700">{summary.total_leads?.toLocaleString()}</p>
                <p className="text-xs text-slate-600 mt-1">Decision Makers</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-green-700">{summary.total_companies?.toLocaleString()}</p>
                <p className="text-xs text-slate-600 mt-1">Companies</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-green-700">{summary.industries_count}</p>
                <p className="text-xs text-slate-600 mt-1">Industries</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-green-700">{summary.countries_count}</p>
                <p className="text-xs text-slate-600 mt-1">Countries</p>
              </div>
            </div>
          </div>

          {/* Summary Table - Collapsible */}
          <details className="group">
            <summary className="flex items-center justify-between cursor-pointer bg-white p-4 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors">
              <span className="font-semibold text-slate-800">View Breakdown by Industry & Country</span>
              <ChevronDown className="h-5 w-5 text-slate-500 group-open:rotate-180 transition-transform" />
            </summary>
            <Card className="border-slate-200 mt-2">
              <CardContent className="pt-4">
                <div className="overflow-x-auto max-h-64 rounded-lg border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>
                        <th className="py-2 px-3 text-left text-xs font-semibold text-slate-600">Industry</th>
                        <th className="py-2 px-3 text-left text-xs font-semibold text-slate-600">Country</th>
                        <th className="py-2 px-3 text-right text-xs font-semibold text-slate-600">Companies</th>
                        <th className="py-2 px-3 text-right text-xs font-semibold text-slate-600">Leads</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.summary?.slice(0, 25).map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-100 hover:bg-green-50/30 transition-colors">
                          <td className="py-2 px-3 text-xs font-medium text-slate-700">{row.industry || "N/A"}</td>
                          <td className="py-2 px-3 text-xs text-slate-600">{row.country || "N/A"}</td>
                          <td className="py-2 px-3 text-right text-xs text-slate-600">{row.company_count}</td>
                          <td className="py-2 px-3 text-right text-xs font-bold text-green-600">{row.decision_maker_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </details>
        </div>
      )}

      {/* Leads Table */}
      {leads.length > 0 && (
        <Card className="border-slate-200">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-slate-800">
                Purchase Manager Leads
                <span className="ml-2 text-sm font-normal text-slate-500">({totalCount.toLocaleString()} total)</span>
              </h4>
              <Button 
                onClick={exportLeads}
                variant="outline"
                className="gap-2 border-green-200 text-green-700 hover:bg-green-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>

            <div className="overflow-x-auto border rounded-xl border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-gradient-to-r from-slate-100 to-slate-50">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Name</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Title</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Company</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Industry</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Country</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Email</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">LinkedIn</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead, idx) => (
                    <tr key={idx} className="border-b border-slate-100 hover:bg-green-50/30 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">{lead.first_name} {lead.last_name}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{lead.title}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-700">{lead.company}</div>
                        {lead.employees && (
                          <span className="text-xs text-slate-400">{lead.employees} employees</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-slate-100 rounded text-xs text-slate-600">{lead.industry}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-green-50 rounded text-xs text-green-700 font-medium">{lead.country}</span>
                      </td>
                      <td className="py-3 px-4">
                        {lead.email && (
                          <a href={`mailto:${lead.email}`} className="text-blue-600 hover:underline text-xs">
                            {lead.email}
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {lead.linkedin_url && (
                          <a href={lead.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs font-medium">
                            View Profile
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
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  Page <span className="font-semibold">{currentPage}</span> of <span className="font-semibold">{totalPages}</span>
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => searchLeads(currentPage - 1)}
                    disabled={currentPage === 1 || searchLoading}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => searchLeads(currentPage + 1)}
                    disabled={currentPage === totalPages || searchLoading}
                    className="gap-1"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default PurchaseManagersSection;
