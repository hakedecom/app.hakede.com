update public.businesses
set primary_brand_logo_data_url = null
where primary_brand_logo_data_url is not null;

update public.business_brands
set logo_data_url = null
where logo_data_url is not null;
