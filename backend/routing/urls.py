from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('risk/', views.calculate_risk, name='calculate_risk'),
    path('routes/', views.calculate_routes, name='calculate_routes'),
    path('weather/', views.weather_forecast, name='weather_forecast'),
]
