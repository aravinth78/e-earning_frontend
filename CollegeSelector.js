import React, { useEffect, useState } from 'react';
import { Autocomplete, CircularProgress, TextField } from '@mui/material';
import { collegeAPI } from '../utils/api';

const MIN_QUERY_LENGTH = 2;

const CollegeSelector = ({
  value,
  onChange,
  label = 'Select College',
  helperText,
  disabled = false,
  multiple = false,
  colleges = null, // Preloaded colleges for better performance
}) => {
  const [options, setOptions] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);

  const [preloadedColleges, setPreloadedColleges] = useState([]);

  // Load all colleges initially if provided or fetch from API
  useEffect(() => {
    let active = true;
    if (colleges && colleges.length > 0) {
      setPreloadedColleges(colleges);
      setOptions(colleges);
    } else {
      const fetchInitial = async () => {
        setLoading(true);
        try {
          const response = await collegeAPI.getAllColleges();
          if (active) {
            setPreloadedColleges(response.data || []);
            setOptions(response.data || []);
          }
        } catch (error) {
          console.error('Failed to load initial colleges', error);
        } finally {
          if (active) setLoading(false);
        }
      };
      fetchInitial();
    }
    return () => { active = false; };
  }, [colleges]);

  useEffect(() => {
    let active = true;
    
    // If no input or query is too short, show preloaded/all colleges
    if (!inputValue || inputValue.length < MIN_QUERY_LENGTH) {
      setOptions(preloadedColleges.length > 0 ? preloadedColleges : (value ? (multiple ? value : [value]) : []));
      return undefined;
    }
    
    // Search locally first if we have preloaded data
    if (preloadedColleges.length > 0) {
      const filtered = preloadedColleges.filter(c => 
        c.name.toLowerCase().includes(inputValue.toLowerCase())
      );
      if (filtered.length > 0) {
        setOptions(filtered);
        return undefined;
      }
    }
    
    // Otherwise, search via API
    setLoading(true);
    const handle = setTimeout(async () => {
      try {
        const response = await collegeAPI.searchColleges(inputValue);
        if (active) {
          setOptions(response.data || []);
        }
      } catch (error) {
        console.error('Failed to search colleges', error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [inputValue, value, multiple, preloadedColleges]);

  return (
    <Autocomplete
      multiple={multiple}
      options={options}
      value={value || (multiple ? [] : null)}
      disabled={disabled}
      onChange={(_, newValue) => onChange(newValue)}
      inputValue={inputValue}
      onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
      getOptionLabel={(option) => option?.name || ''}
      isOptionEqualToValue={(option, val) => option?.id === val?.id}
      filterSelectedOptions
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          helperText={helperText}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={16} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
};

export default CollegeSelector;
